#!/usr/bin/env bash
# KalkanKent — tüm testleri çalıştırır ve TESTS.md'yi gerçek sonuçlardan yeniden üretir.
set -u
cd "$(dirname "$0")/.."
mkdir -p tests/sonuclar
echo "== Birim testleri (node:test) =="
node --test --test-reporter=spec tests/unit.test.js | tee tests/sonuclar/birim-sonuc.txt
echo "== Uçtan uca testler (Playwright + Chromium) =="
python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
sleep 1
python3 tests/e2e_test.py | tee tests/sonuclar/e2e-cikti.txt
kill $SRV 2>/dev/null
python3 tools/tests_rapor.py
