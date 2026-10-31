#!/usr/bin/env python3
"""Fetch small time windows of a remote WebM via HTTP range requests.

usage: webm_ranges.py <url> <outdir> t1 t2 ...   (seconds)
Writes <outdir>/seg_<t>.webm = header + clusters covering [t-4, t+5].
"""
import sys, os, urllib.request, time, bisect

UA = "PhantomArtProject/1.0 (contact: none)"

def rng(url, a, b):
    for i in range(6):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Range": f"bytes={a}-{b}"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except Exception as e:
            sys.stderr.write(f"range retry {i} {e}\n")
            time.sleep(5 + 10 * i)
    raise RuntimeError("range fail")

def vint(buf, p, keep_marker=False):
    b = buf[p]
    n = 1
    mask = 0x80
    while n <= 8 and not (b & mask):
        mask >>= 1
        n += 1
    val = b if keep_marker else (b & (mask - 1))
    for i in range(1, n):
        val = (val << 8) | buf[p + i]
    return val, n

def elements(buf, start, end):
    p = start
    while p < end:
        eid, n1 = vint(buf, p, keep_marker=True)
        size, n2 = vint(buf, p + n1)
        hdr = n1 + n2
        yield eid, p, p + hdr, size
        if size == (1 << (7 * n2)) - 1:  # unknown size
            return
        p = p + hdr + size

def uint(buf, a, n):
    v = 0
    for i in range(n):
        v = (v << 8) | buf[a + i]
    return v

def main():
    url, outdir = sys.argv[1], sys.argv[2]
    ts = [float(x) for x in sys.argv[3:]]
    head = rng(url, 0, 262143)
    # EBML header
    eid, p, d, size = next(elements(head, 0, len(head)))
    seg_start = d + size
    eid, p, seg_data, seg_size = next(elements(head, seg_start, len(head)))
    assert eid == 0x18538067, hex(eid)
    cues_pos = None
    tscale = 1000000
    first_cluster = None
    for eid, p, d, size in elements(head, seg_data, len(head)):
        if eid == 0x114D9B74:  # SeekHead
            for e2, p2, d2, s2 in elements(head, d, d + size):
                if e2 == 0x4DBB:
                    sid = spos = None
                    for e3, p3, d3, s3 in elements(head, d2, d2 + s2):
                        if e3 == 0x53AB:
                            sid = uint(head, d3, s3)
                        elif e3 == 0x53AC:
                            spos = uint(head, d3, s3)
                    if sid == 0x1C53BB6B:
                        cues_pos = seg_data + spos
        elif eid == 0x1549A966:
            for e2, p2, d2, s2 in elements(head, d, d + size):
                if e2 == 0x2AD7B1:
                    tscale = uint(head, d2, s2)
        elif eid == 0x1F43B675:
            first_cluster = p
            break
        if d + size > len(head):
            break
    assert first_cluster and cues_pos, (first_cluster, cues_pos)
    header = head[:first_cluster]
    # read cues
    ch = rng(url, cues_pos, cues_pos + 15)
    eid, n1 = vint(ch, 0, True)
    size, n2 = vint(ch, n1)
    cues = rng(url, cues_pos, cues_pos + n1 + n2 + size - 1)
    pts = []
    for e2, p2, d2, s2 in elements(cues, n1 + n2, len(cues)):
        if e2 != 0xBB:
            continue
        ct = cp = None
        for e3, p3, d3, s3 in elements(cues, d2, d2 + s2):
            if e3 == 0xB3:
                ct = uint(cues, d3, s3)
            elif e3 == 0xB7:
                for e4, p4, d4, s4 in elements(cues, d3, d3 + s3):
                    if e4 == 0xF1:
                        cp = uint(cues, d4, s4)
        if ct is not None and cp is not None:
            pts.append((ct * tscale / 1e9, seg_data + cp))
    pts.sort()
    times = [x[0] for x in pts]
    sys.stderr.write(f"{len(pts)} cue points, header {len(header)} bytes\n")
    for t in ts:
        i = max(0, bisect.bisect_right(times, t - 4) - 1)
        j = bisect.bisect_left(times, t + 5)
        a = pts[i][1]
        b = pts[j][1] - 1 if j < len(pts) else cues_pos - 1
        time.sleep(3)
        data = rng(url, a, b)
        out = os.path.join(outdir, f"seg_{int(t)}.webm")
        with open(out, "wb") as f:
            f.write(header + data)
        print(t, pts[i][0], len(data), out, flush=True)

if __name__ == "__main__":
    main()
