from typing import List
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, mean_absolute_error, root_mean_squared_error
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier, XGBRegressor

from app.schemas.api_schemas import HorizonPrediction, PredictionResponse
from app.services.cache import prediction_cache
from app.services.market_data import fetch_market_dataframe

FEATURE_COLUMNS = [
    "ret_1d",
    "ret_3d",
    "ret_5d",
    "ret_10d",
    "ret_20d",
    "vol_5d",
    "vol_10d",
    "vol_20d",
    "rsi_14",
    "macd_norm",
    "price_to_sma20",
    "price_to_sma50",
    "ema12_to_ema26",
    "volume_ratio_20",
    "hl_range_pct",
]


def _build_feature_matrix(df: pd.DataFrame) -> pd.DataFrame:
    """Create strictly backward-looking features with zero future-data leakage."""
    f = pd.DataFrame(index=df.index)
    close = df["Close"].astype(float)
    volume = df["Volume"].astype(float).replace(0.0, np.nan)

    f["ret_1d"] = close.pct_change(1)
    f["ret_3d"] = close.pct_change(3)
    f["ret_5d"] = close.pct_change(5)
    f["ret_10d"] = close.pct_change(10)
    f["ret_20d"] = close.pct_change(20)

    daily_ret = close.pct_change(1)
    f["vol_5d"] = daily_ret.rolling(5).std()
    f["vol_10d"] = daily_ret.rolling(10).std()
    f["vol_20d"] = daily_ret.rolling(20).std()

    f["rsi_14"] = df["RSI_14"] / 100.0
    f["macd_norm"] = (df["MACD"] - df["MACD_Signal"]) / close
    f["price_to_sma20"] = (close / df["SMA_20"]) - 1.0
    f["price_to_sma50"] = (close / df["SMA_50"]) - 1.0
    f["ema12_to_ema26"] = (df["EMA_12"] / df["EMA_26"]) - 1.0

    vol_sma20 = volume.rolling(20).mean()
    f["volume_ratio_20"] = (volume / vol_sma20).clip(upper=10.0)
    f["hl_range_pct"] = (df["High"] - df["Low"]) / close

    return f[FEATURE_COLUMNS]


def run_ml_predictions(ticker: str, demo: bool = False) -> PredictionResponse:
    clean_ticker = ticker.strip().upper()
    cache_key = f"pred:{clean_ticker}:demo={demo}"
    if cache_key in prediction_cache:
        return prediction_cache[cache_key]

    df, meta = fetch_market_dataframe(clean_ticker, demo=demo)
    features_df = _build_feature_matrix(df)

    # Latest row for live inference (must have valid features)
    latest_row = features_df.iloc[[-1]]
    if latest_row.isna().any(axis=1).iloc[0]:
        raise ValueError(
            f"Insufficient recent indicator history to generate ML features for '{clean_ticker}'."
        )

    current_price = float(df["Close"].iloc[-1])
    horizons_out: List[HorizonPrediction] = []
    split_description = ""

    for h in [1, 5, 10]:
        future_ret = (df["Close"].shift(-h) / df["Close"]) - 1.0
        dataset = features_df.copy()
        dataset["target_ret"] = future_ret
        dataset = dataset.dropna()

        if len(dataset) < 100:
            raise ValueError(
                f"Not enough historical samples ({len(dataset)}) for {h}-day ML training on '{clean_ticker}'."
            )

        X = dataset[FEATURE_COLUMNS].values
        y_reg = dataset["target_ret"].values
        y_cls = (y_reg > 0.0).astype(int)

        # Chronological 80/20 split with an h-bar purge gap to avoid horizon overlap leakage
        split_idx = int(len(dataset) * 0.8)
        train_end = max(50, split_idx - h)
        X_train, y_reg_train, y_cls_train = X[:train_end], y_reg[:train_end], y_cls[:train_end]
        X_test, y_reg_test, y_cls_test = X[split_idx:], y_reg[split_idx:], y_cls[split_idx:]

        if len(X_test) < 15:
            raise ValueError(f"Insufficient holdout test samples for {h}-day evaluation.")

        scaler_eval = StandardScaler()
        X_train_s = scaler_eval.fit_transform(X_train)
        X_test_s = scaler_eval.transform(X_test)

        reg_eval = XGBRegressor(
            n_estimators=120,
            max_depth=3,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=42,
            n_jobs=2,
        )
        reg_eval.fit(X_train_s, y_reg_train)
        y_reg_pred_test = reg_eval.predict(X_test_s)

        # Handle edge case where y_cls_train has only one class
        if len(np.unique(y_cls_train)) < 2:
            dir_acc = float(accuracy_score(y_cls_test, np.zeros_like(y_cls_test)))
        else:
            cls_eval = XGBClassifier(
                n_estimators=120,
                max_depth=3,
                learning_rate=0.05,
                subsample=0.85,
                colsample_bytree=0.85,
                eval_metric="logloss",
                random_state=42,
                n_jobs=2,
            )
            cls_eval.fit(X_train_s, y_cls_train)
            y_cls_pred_test = cls_eval.predict(X_test_s)
            dir_acc = float(accuracy_score(y_cls_test, y_cls_pred_test))

        mae_pct = float(mean_absolute_error(y_reg_test, y_reg_pred_test) * 100.0)
        rmse_pct = float(root_mean_squared_error(y_reg_test, y_reg_pred_test) * 100.0)

        # Refit on all labeled historical data for forward inference
        scaler_full = StandardScaler()
        X_full_s = scaler_full.fit_transform(X)
        X_latest_s = scaler_full.transform(latest_row.values)

        reg_full = XGBRegressor(
            n_estimators=120,
            max_depth=3,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=42,
            n_jobs=2,
        )
        reg_full.fit(X_full_s, y_reg)
        pred_ret = float(reg_full.predict(X_latest_s)[0])

        if len(np.unique(y_cls)) < 2:
            prob_up = 0.5
        else:
            cls_full = XGBClassifier(
                n_estimators=120,
                max_depth=3,
                learning_rate=0.05,
                subsample=0.85,
                colsample_bytree=0.85,
                eval_metric="logloss",
                random_state=42,
                n_jobs=2,
            )
            cls_full.fit(X_full_s, y_cls)
            probs = cls_full.predict_proba(X_latest_s)[0]
            prob_up = float(probs[1]) if len(probs) > 1 else 0.5

        prob_down = 1.0 - prob_up
        pred_ret_pct = pred_ret * 100.0
        pred_price = current_price * (1.0 + pred_ret)

        if not split_description:
            split_description = (
                f"Chronological 80/20 walk-forward split with {h}-bar purge gap "
                f"({len(X_train)} train / {len(X_test)} out-of-sample test bars)"
            )

        horizons_out.append(
            HorizonPrediction(
                horizon_days=h,
                predicted_return_pct=round(pred_ret_pct, 2),
                predicted_price=round(pred_price, 2),
                prob_up=round(prob_up * 100.0, 1),
                prob_down=round(prob_down * 100.0, 1),
                direction="UP" if pred_ret_pct >= 0 else "DOWN",
                uncertainty_band_pct=round(rmse_pct, 2),
                backtest_directional_accuracy=round(dir_acc * 100.0, 1),
                backtest_mae_pct=round(mae_pct, 2),
                backtest_rmse_pct=round(rmse_pct, 2),
                train_samples=len(X_train),
                test_samples=len(X_test),
            )
        )

    result = PredictionResponse(
        ticker=clean_ticker,
        is_demo=demo,
        data_source=meta["data_source"],
        current_price=round(current_price, 2),
        model_type="XGBoost Regressor + Classifier (with StandardScaler)",
        feature_count=len(FEATURE_COLUMNS),
        chronological_split_info=split_description,
        disclaimer=(
            "Research & decision-support estimate only. Historical backtest accuracy does not "
            "guarantee future returns; uncertainty bands reflect out-of-sample RMSE."
        ),
        horizons=horizons_out,
    )
    prediction_cache[cache_key] = result
    return result
