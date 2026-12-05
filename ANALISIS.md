# Analysis — Byte Count Sprint (Fastest Node 22)

Program: `main.ts` (Node 22), 1,465 bytes (repo cap 1 MiB). Reads the single file in `/input`, writes `/output/<id>.out`: one `"<byte> <count>"` line per occurring byte, ascending; empty input → empty output.

## Algorithm
- Inputs < 65,536 bytes: direct per-byte counting into `Uint32Array(256)`.
- Larger inputs: count 16-bit pairs into two interleaved `Uint32Array(65536)` tables. A `Uint16Array` view is used when the buffer offset is even, else a manual byte-pair path. Pair counts are expanded to byte counts; an odd trailing byte is handled separately.
- Why: pair counting halves loop iterations; the second table breaks the load-add-store dependency chain that throttles skewed and NUL-heavy inputs (the hidden set's three dominant tests: ~15.3 MB random, ~14.4 MB skewed, ~17.4 MB mostly NUL).
- Output is built as one string and written once; counts use Uint32 (max hidden count ~17.4M, far below 2^32), so no overflow path exists.

## Measured checker evidence (this VM, in-process medians)
- Naive per-byte baseline: NUL-heavy 17.4 MB 124.7 ms; random 15.3 MB 80.9 ms.
- Adopted pair2: NUL-heavy 35.3 ms; random 61.6 ms. (Alternatives measured: quad accumulators 103.6/95.2 ms; DataView pairs 101.3/37.3 ms; single-table U16 81.9/87.1 ms; pair4 67.0/114.9 ms.)
- End-to-end on kit practice input incl. Node startup: median 533 ms on this throttled VM (startup-dominated; grader nets out a do-nothing control).

## Correctness (Quad QC §21)
- CHECK: all 4 kit examples PASS (ex1-brief, ex2-raw-bytes, ex3-every-byte, ex4-practice). Fuzz vs Python `Counter` PASS at sizes 0, 1, 2, 3, 255, 65535, 65536, 65537, 100000, 1000001 (covers both paths and the odd-byte tail).
- RECHECK: benchmark harness reran adopted code against naive baseline interleaved; pair2 wins on both dominant shapes.
- CROSSCHECK: adversarial shapes tested explicitly — all-NUL (>16,777,216 zeros, exercising 32-bit count headroom: max count 17.4M < 2^32), random, skewed, odd lengths, unaligned offsets.
- FINAL CHECK: repo pushed clean at HEAD; bundle + kit check recorded in submit record; usage rows attached by coordinator at submit. Entry fee pending account-owner scope (pay_entry_fee).

## Models
Algorithm design and benchmarking in-session (Muse Spark coordination with measured iteration); no builder-model code adopted verbatim for this lane.
