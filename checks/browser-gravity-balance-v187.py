#!/usr/bin/env python3
"""Acceptance test for the v187 Cavendish torsion-balance bench."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
import runpy

Motion=runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]

def observe(bench):
    bench.tap("gravity-sample")
    bench.check_gate("Treo cầu thử")
    bench.drag("gravity-test","gravity-test-slot")
    bench.tap("gravity-sample")
    bench.check_gate("Đặt cầu nguồn")
    bench.drag("gravity-source","gravity-source-slot")
    bench.tap("gravity-engage")
    bench.tap("gravity-zero")
    bench.check_gate("ra khỏi ray")
    bench.tap("gravity-engage")
    bench.tap("gravity-zero")
    bench.tap("gravity-engage")
    bench.tap("gravity-sample")
    first=bench.measure(1)
    assert first["forceUN"]==.04005 and first["distance"]==1
    bench.field("[data-gravity-setting=distance]",2)
    bench.tap("gravity-sample")
    second=bench.measure(2)
    assert second["forceUN"]==.01001 and second["inverseSquare"]==.25
    assert abs(first["forceUN"]/second["forceUN"]-4)<.002
    with bench.page.expect_download() as exported:
        bench.key("[data-practice-action=json]")
    payload=json.loads(Path(exported.value.path()).read_text(encoding="utf-8"))
    assert "runs" in payload and payload["runs"][0]["readings"]
    bench.page.reload(wait_until="domcontentloaded")
    bench.ready()
    assert bench.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    assert not bench.errors,bench.errors

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    args=parser.parse_args()
    with sync_playwright() as play:
        browser=play.chromium.launch(executable_path=args.chromium,headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        try:
            for width in (1366,390,320):
                bench=Motion(browser,args.url,"gravitational_force",width)
                try:
                    expect(bench.shell.locator("[data-lab-guide]")).to_have_count(1)
                    observe(bench)
                    print(f"PASS gravitational_force v187 3D {width}px: Cavendish guide, assembly, inverse-square readings, JSON and reload",flush=True)
                finally: bench.context.close()
        finally: browser.close()

if __name__=="__main__": main()
