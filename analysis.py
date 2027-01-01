"""Offline paired bootstrap for Research lab CSV exports. No data leaves this device."""
import argparse
import numpy as np
import pandas as pd
import plotly.express as px

def analysis(path):
    df = pd.read_csv(path, usecols=["seed", "adaptive", "fixed", "discount"])
    if len(df) < 2 or df.seed.duplicated().any() or not np.isfinite(df.to_numpy()).all():
        raise ValueError("Provide at least two complete, unique seed rows.")
    rng = np.random.default_rng(42)
    for policy in ["fixed", "discount"]:
        delta = (df.adaptive - df[policy]).to_numpy()
        means = rng.choice(delta, (5000, len(delta))).mean(axis=1)
        lo, hi = np.percentile(means, [2.5, 97.5])
        print(f"Adaptive minus {policy} (INR)  {delta.mean():,.0f}  |  95% bootstrap interval [{lo:,.0f}, {hi:,.0f}]")
    fig = px.line(df, x="seed", y=["adaptive", "fixed", "discount"], markers=True,
                  labels={"value":"Cumulative profit (INR)", "variable":"Policy"},
                  title="RivalScope · Matched simulations", template="plotly_dark")
    fig.write_html("policy-comparison.html", include_plotlyjs=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("csv", help="CSV from Research > Download trials")
    analysis(parser.parse_args().csv)
