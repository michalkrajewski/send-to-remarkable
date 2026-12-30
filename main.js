"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => SendToRemarkablePlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian2 = require("obsidian");

// src/cloud.ts
var import_obsidian = require("obsidian");
var AUTH_HOST = "https://webapp-prod.cloud.remarkable.engineering";
var UPLOAD_HOST = "https://internal.cloud.remarkable.com";
var CloudError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
};
function uuid4() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = b[6] & 15 | 64;
  b[8] = b[8] & 63 | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function base64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin);
}
async function registerDevice(code) {
  const clean = code.trim().toLowerCase();
  if (clean.length !== 8) {
    throw new CloudError("The one-time code should be 8 characters long.");
  }
  const resp = await (0, import_obsidian.requestUrl)({
    url: `${AUTH_HOST}/token/json/2/device/new`,
    method: "POST",
    contentType: "application/json",
    headers: { Authorization: "Bearer" },
    body: JSON.stringify({
      code: clean,
      deviceDesc: "browser-chrome",
      deviceID: uuid4()
    }),
    throw: false
  });
  if (resp.status >= 400 || !resp.text) {
    throw new CloudError(
      `reMarkable rejected the code (HTTP ${resp.status}). Codes expire after a few minutes: get a fresh one and try again.`,
      resp.status
    );
  }
  return resp.text.trim();
}
async function sessionToken(deviceToken) {
  const resp = await (0, import_obsidian.requestUrl)({
    url: `${AUTH_HOST}/token/json/2/user/new`,
    method: "POST",
    headers: { Authorization: `Bearer ${deviceToken}` },
    throw: false
  });
  if (resp.status >= 400 || !resp.text) {
    throw new CloudError(
      `Could not sign in to reMarkable (HTTP ${resp.status}). Reconnect in the plugin settings.`,
      resp.status
    );
  }
  return resp.text.trim();
}
var RemarkableCloud = class {
  constructor(deviceToken) {
    this.deviceToken = deviceToken;
    this.session = null;
  }
  /** Upload a document to the root of the reMarkable library. Returns its id. */
  async upload(name, bytes, mime) {
    let resp = await this.post(name, bytes, mime);
    if (resp.status === 401 || resp.status === 403) {
      this.session = null;
      resp = await this.post(name, bytes, mime);
    }
    if (resp.status >= 400) {
      throw new CloudError(
        `Upload failed (HTTP ${resp.status})${resp.text ? `: ${resp.text.slice(0, 200)}` : ""}`,
        resp.status
      );
    }
    try {
      return resp.json.docID ?? "";
    } catch {
      return "";
    }
  }
  async post(name, bytes, mime) {
    if (!this.session) this.session = await sessionToken(this.deviceToken);
    return (0, import_obsidian.requestUrl)({
      url: `${UPLOAD_HOST}/doc/v2/files`,
      method: "POST",
      contentType: mime,
      headers: {
        Authorization: `Bearer ${this.session}`,
        "rm-meta": base64Utf8(JSON.stringify({ file_name: name })),
        "rm-source": "RoR-Browser"
      },
      body: bytes,
      throw: false
    });
  }
};

// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i = 0; i < 31; ++i) {
    b[i] = start += 1 << eb[i - 1];
  }
  var r = new i32(b[30]);
  for (var i = 1; i < 30; ++i) {
    for (var j = b[i]; j < b[i + 1]; ++j) {
      r[j] = j - b[i] << 5 | i;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i = 0;
  var l = new u16(mb);
  for (; i < s; ++i) {
    if (cd[i])
      ++l[cd[i] - 1];
  }
  var le = new u16(mb);
  for (i = 1; i < mb; ++i) {
    le[i] = le[i - 1] + l[i - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        var sv = i << 4 | cd[i];
        var r_1 = mb - cd[i];
        var v = le[cd[i] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i = 0; i < d.length; ++i) {
    if (d[i])
      t.push({ s: i, f: d[i] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (s <= 1) {
    var c = s && t[0].s;
    var v = new u8(c + 1);
    v[c] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i2 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i2].f ? i0++ : i2++];
    r = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i = 1; i < s; ++i) {
    if (t2[i].s > maxSym)
      maxSym = t2[i].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (; i < s; ++i) {
      var i2_1 = t2[i].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i;
    }
    for (; i >= 0 && dt; --i) {
      var i2_3 = t2[i].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n, l, d) {
  return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i = 1; i <= s; ++i) {
    if (c[i] == cln && i != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (; cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (; cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i = 0; i < cl.length; ++i)
    l += cf[i] * cl[i];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i = 0; i < s; ++i)
    out[o + i + 4] = dat[i];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i = 0; i < lclt.length; ++i)
    ++lcfreq[lclt[i] & 31];
  for (var i = 0; i < lcdt.length; ++i)
    ++lcfreq[lcdt[i] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i = 0; i < nlcc; ++i)
      wbits(out, p + 3 * i, lct[clim[i]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0; it < 2; ++it) {
      var clct = lcts[it];
      for (var i = 0; i < clct.length; ++i) {
        var len = clct[i] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i] >> 5 & 127), p += clct[i] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i = 0; i < li; ++i) {
    var sym = syms[i];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z == null ? dat.length : st.z;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7, wi = st.w || 0;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i2) {
      return (dat[i2] ^ dat[i2 + 1] << bs1_1 ^ dat[i2 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25e3);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i = st.i || 0, li = 0, bs = wi;
    for (; i + 2 < s; ++i) {
      var hv = hsh(i);
      var imod = i & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i) {
        var rem = s - i;
        if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i - bs, pos);
          li = lc_1 = eb = 0, bs = i;
          for (var j = 0; j < 286; ++j)
            lf[j] = 0;
          for (var j = 0; j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i + l] == dat[i + l - dif]) {
              var nl = 0;
              for (; nl < ml && dat[i + nl] == dat[i + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0; j < mmd; ++j) {
                  var ti = i - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i];
          ++lf[dat[i]];
        }
      }
    }
    for (i = Math.max(i, wi); i < s; ++i) {
      syms[li++] = dat[i];
      ++lf[dat[i]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i;
    }
  } else {
    var z = Math.max(s, wi + lst);
    for (var i = wi; i < z; i += 65535) {
      var e = i + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var crct = /* @__PURE__ */ (function() {
  var t = new Int32Array(256);
  for (var i = 0; i < 256; ++i) {
    var c = i, k = 9;
    while (--k)
      c = (c & 1 && -306674912) ^ c >>> 1;
    t[i] = c;
  }
  return t;
})();
var crc = function() {
  var c = -1;
  return {
    p: function(d) {
      var cr = c;
      for (var i = 0; i < d.length; ++i)
        cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
      c = cr;
    },
    d: function() {
      return ~c;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a, b) {
  var o = {};
  for (var k in a)
    o[k] = a[k];
  for (var k in b)
    o[k] = b[k];
  return o;
};
var wbytes = function(d, b, v) {
  for (; v; ++b)
    d[b] = v, v >>>= 8;
};
var wbytes8 = function(d, b, v) {
  for (; v; ++b)
    v -= d[b] = v % 256, v /= 256;
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
var fltn = function(d, p, t, o) {
  for (var k in d) {
    var val = d[k], n = p + k, op = o;
    if (Array.isArray(val))
      op = mrg(o, val[1]), val = val[0];
    if (ArrayBuffer.isView(val))
      t[n] = [val, op];
    else {
      t[n += "/"] = [new u8(0), op];
      fltn(val, n, t, o);
    }
  }
};
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i = 0; i < str.length; ++i)
      ar_1[i] = str.charCodeAt(i);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w = function(v) {
    ar[ai++] = v;
  };
  for (var i = 0; i < l; ++i) {
    if (ai + 5 > ar.length) {
      var n = new u8(ai + 8 + (l - i << 1));
      n.set(ar);
      ar = n;
    }
    var c = str.charCodeAt(i);
    if (c < 128 || latin1)
      w(c);
    else if (c < 2048)
      w(192 | c >> 6), w(128 | c & 63);
    else if (c > 55295 && c < 57344)
      c = 65536 + ((c & 1023) << 10) | str.charCodeAt(++i) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
    else
      w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
  }
  return slc(ar, 0, ai);
}
var exfl = function(ex) {
  var le = 0;
  if (ex) {
    for (var k in ex) {
      var l = ex[k].length;
      le += l + 4;
    }
  }
  if (le > 65535)
    err(9);
  return le;
};
var z64es = function(su, sc, lh) {
  return Math.max(su, sc, lh) > 4294967295 ? lh < 0 ? 20 : 28 : 0;
};
var wzh = function(d, b, f, fn, u, c, ce, co) {
  var fl2 = fn.length, col = co && co.length;
  var ex = f.extra, su = f.size;
  if (ex && ex[1])
    err(9);
  wbytes(d, b, ce >= 0 ? 33639248 : 67324752), b += 4;
  if (ce >= 0)
    d[b++] = 20, d[b++] = f.os;
  d[b] = 20, b += 2;
  d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
  d[b++] = f.compression, d[b++] = f.compression >> 8;
  var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
  if (y < 0 || y > 119)
    err(10);
  wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
  if (c >= 0) {
    var z64s = z64es(su, c, ce);
    if (z64s) {
      var z64e = new u8(z64s - 4);
      ex = mrg(ex || {}, { 1: z64e });
      wbytes8(z64e, 0, su);
      wbytes8(z64e, 8, c);
      if (ce >= 0) {
        wbytes8(z64e, 16, ce);
        ce = 4294967295;
      }
      su = c = 4294967295;
    }
    wbytes(d, b, f.crc);
    wbytes(d, b + 4, c);
    wbytes(d, b + 8, su);
  }
  wbytes(d, b + 12, fl2);
  wbytes(d, b + 14, exfl(ex)), b += 16;
  if (ce >= 0) {
    wbytes(d, b, col);
    wbytes(d, b + 6, f.attrs);
    wbytes(d, b + 10, ce), b += 14;
  }
  d.set(fn, b);
  b += fl2;
  for (var k in ex) {
    var exf = ex[k], l = exf.length;
    wbytes(d, b, +k);
    wbytes(d, b + 2, l);
    d.set(exf, b + 4), b += 4 + l;
  }
  if (col)
    d.set(co, b), b += col;
  return b;
};
var zfl = function(c, e) {
  return c > 65535 || e > 4294967295 ? 98 : 22;
};
var wzf = function(o, b, p, c, d, e) {
  if (c > 65535 || e > 4294967295) {
    wbytes(o, b, 101075792);
    o[b + 4] = 44;
    o[b + 12] = o[b + 14] = 45;
    wbytes8(o, b + 24, c);
    wbytes8(o, b + 32, c);
    wbytes8(o, b + 40, d);
    wbytes8(o, b + 48, e);
    wbytes(o, b + 56, 117853008);
    wbytes8(o, b + 64, b + p);
    o[b + 72] = 1;
    c = 65535, d = e = 4294967295, b += 76;
  }
  wbytes(o, b, 101010256);
  wbytes(o, b + 8, c);
  wbytes(o, b + 10, c);
  wbytes(o, b + 12, d);
  wbytes(o, b + 16, e);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r = /* @__PURE__ */ Object.create(null);
  var files = [];
  fltn(data, "", r, opts);
  var o = 0;
  var tot = 0;
  for (var fn in r) {
    var _a2 = r[fn], file = _a2[0], p = _a2[1];
    var compression = p.level == 0 ? 0 : 8;
    var f = strToU8(fn), s = f.length;
    var com = p.comment, m = com && strToU8(com), ms = m ? m.length : 0;
    var exl = exfl(p.extra);
    if (s > 65535)
      err(11);
    if (ms > 65535)
      err(15);
    var d = compression ? deflateSync(file, p) : file, l = d.length;
    var c = crc();
    c.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c.d(),
      c: d,
      f,
      m,
      u: s != fn.length || m && com.length != ms,
      o,
      compression
    }));
    var linc = 30 + s + exl + z64es(file.length, l, -1) + l;
    tot += linc + 46 + s + exl + z64es(file.length, l, o) + ms;
    o += linc;
  }
  var out = new u8(tot + zfl(files.length, o)), oe = o, cdl = tot - o;
  for (var i = 0; i < files.length; ++i) {
    var f = files[i];
    out.set(f.c, wzh(out, f.o, f, f.f, f.u, f.c.length, -1));
    o = wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m);
  }
  wzf(out, o, 0, files.length, cdl, oe);
  return out;
}

// src/epub.ts
function escapeXml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function stylesheet(fontSizePercent) {
  return `
body { font-family: serif; font-size: ${fontSizePercent}%; line-height: 1.5; margin: 0 4%; }
h1, h2, h3, h4, h5, h6 { font-family: sans-serif; line-height: 1.25; margin: 1.4em 0 0.5em; page-break-after: avoid; }
h1 { font-size: 1.6em; } h2 { font-size: 1.35em; } h3 { font-size: 1.15em; }
p { margin: 0 0 0.8em; }
a { color: inherit; text-decoration: underline; }
img { max-width: 100%; height: auto; }
blockquote { margin: 1em 0; padding: 0 0 0 1em; border-left: 3px solid #666; }
pre { font-family: monospace; font-size: 0.8em; line-height: 1.35; white-space: pre-wrap; word-wrap: break-word; border: 1px solid #999; padding: 0.6em; margin: 1em 0; }
code { font-family: monospace; font-size: 0.9em; }
pre code { font-size: 1em; }
table { border-collapse: collapse; width: 100%; margin: 1em 0; font-size: 0.9em; }
th, td { border: 1px solid #666; padding: 0.3em 0.5em; text-align: left; vertical-align: top; }
th { font-family: sans-serif; }
hr { border: 0; border-top: 1px solid #666; margin: 1.5em 0; }
ul, ol { margin: 0 0 0.8em; padding-left: 1.5em; }
li { margin: 0.2em 0; }
mark { background: #ddd; }
.callout { border: 1px solid #666; border-left-width: 4px; padding: 0.5em 0.8em; margin: 1em 0; }
.callout-title { font-family: sans-serif; font-weight: bold; margin-bottom: 0.3em; }
.tag { font-family: sans-serif; font-size: 0.85em; }
.footnotes { font-size: 0.85em; }
input[type="checkbox"] { margin-right: 0.4em; }
`.trim();
}
function buildEpub(input) {
  const title = escapeXml(input.title);
  const author = escapeXml(input.author);
  const lang = escapeXml(input.language || "en");
  const id = `urn:uuid:${crypto.randomUUID()}`;
  const modified = (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d+Z$/, "Z");
  const container = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  const imageItems = input.images.map(
    (img, i) => `    <item id="img${i}" href="${escapeXml(img.path)}" media-type="${img.mime}"/>`
  ).join("\n");
  const noteProps = /<svg[\s>]/.test(input.bodyXhtml) ? ' properties="svg"' : "";
  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="${lang}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">${id}</dc:identifier>
    <dc:title>${title}</dc:title>
    <dc:language>${lang}</dc:language>
    <dc:creator>${author}</dc:creator>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="css" href="style.css" media-type="text/css"/>
    <item id="note" href="note.xhtml" media-type="application/xhtml+xml"${noteProps}/>
${imageItems}
  </manifest>
  <spine toc="ncx">
    <itemref idref="note"/>
  </spine>
</package>`;
  const nav = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}">
<head><title>${title}</title></head>
<body>
  <nav epub:type="toc"><ol><li><a href="note.xhtml">${title}</a></li></ol></nav>
</body>
</html>`;
  const ncx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="${id}"/></head>
  <docTitle><text>${title}</text></docTitle>
  <navMap>
    <navPoint id="np1" playOrder="1"><navLabel><text>${title}</text></navLabel><content src="note.xhtml"/></navPoint>
  </navMap>
</ncx>`;
  const note = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${lang}">
<head>
  <title>${title}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
${input.bodyXhtml}
</body>
</html>`;
  const files = {
    mimetype: [strToU8("application/epub+zip"), { level: 0 }],
    "META-INF/container.xml": strToU8(container),
    "OEBPS/content.opf": strToU8(opf),
    "OEBPS/nav.xhtml": strToU8(nav),
    "OEBPS/toc.ncx": strToU8(ncx),
    "OEBPS/style.css": strToU8(stylesheet(input.fontSizePercent)),
    "OEBPS/note.xhtml": strToU8(note)
  };
  for (const img of input.images) {
    files[`OEBPS/${img.path}`] = [img.data, { level: 0 }];
  }
  return zipSync(files, { level: 6 });
}

// src/render.ts
var REMOVE = [
  "script",
  "iframe",
  "button",
  "audio",
  "video",
  "object",
  "embed",
  ".copy-code-button",
  ".frontmatter",
  ".frontmatter-container",
  ".metadata-container",
  ".collapse-indicator",
  ".heading-collapse-indicator",
  ".list-collapse-indicator",
  ".callout-icon",
  ".callout-fold",
  ".markdown-embed-link",
  ".edit-block-button",
  ".list-bullet"
].join(",");
var KEEP_ANYWHERE = /* @__PURE__ */ new Set(["class", "id", "title", "lang", "dir"]);
var KEEP_ON = {
  a: ["href"],
  img: ["src", "alt"],
  input: ["type", "checked", "disabled"],
  td: ["colspan", "rowspan"],
  th: ["colspan", "rowspan"],
  ol: ["start"]
};
var MIME_BY_EXT = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  webp: "image/webp"
};
var EXT_BY_MIME = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/webp": "webp"
};
function mimeForExtension(ext) {
  return MIME_BY_EXT[ext.toLowerCase()];
}
async function packageImages(root, load) {
  const out = [];
  const imgs = Array.from(root.querySelectorAll("img"));
  for (const img of imgs) {
    let loaded = null;
    try {
      loaded = await load(img);
    } catch {
      loaded = null;
    }
    const ext = loaded ? EXT_BY_MIME[loaded.mime.split(";")[0].trim()] : void 0;
    if (!loaded || !ext) {
      const alt = img.getAttribute("alt");
      const stub = root.ownerDocument.createElement("em");
      stub.textContent = alt ? `[image: ${alt}]` : "[image]";
      img.replaceWith(stub);
      continue;
    }
    const path = `images/img${out.length + 1}.${ext}`;
    out.push({ path, mime: `image/${ext === "jpg" ? "jpeg" : ext === "svg" ? "svg+xml" : ext}`, data: loaded.data });
    img.setAttribute("src", path);
    if (!img.hasAttribute("alt")) img.setAttribute("alt", "");
  }
  return out;
}
function cleanDom(root) {
  const doc = root.ownerDocument;
  root.querySelectorAll(REMOVE).forEach((el) => el.remove());
  root.querySelectorAll("style").forEach((el) => {
    if (!el.closest("svg")) el.remove();
  });
  root.querySelectorAll("a").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    const external = /^(https?:|mailto:)/i.test(href);
    const footnote = href.startsWith("#");
    if (!external && !footnote) {
      const span = doc.createElement("span");
      while (a.firstChild) span.appendChild(a.firstChild);
      a.replaceWith(span);
    }
  });
  const all = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const el of all) {
    if (el.closest("svg")) {
      for (const attr of Array.from(el.attributes)) {
        if (/^on/i.test(attr.name) || /^\s*javascript:/i.test(attr.value)) {
          el.removeAttribute(attr.name);
        }
      }
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const keep = KEEP_ANYWHERE.has(name) || (KEEP_ON[el.localName] ?? []).includes(name);
      if (!keep) el.removeAttribute(attr.name);
    }
  }
}
function toXhtml(root, serializer) {
  return serializer.serializeToString(root).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "");
}

// src/main.ts
var DEFAULTS = {
  deviceToken: "",
  addTitleHeading: true,
  fontSizePercent: 100,
  author: "Obsidian",
  language: "en"
};
var CONNECT_URL = "https://my.remarkable.com/device/browser/connect";
var SENDABLE = /* @__PURE__ */ new Set(["md", "pdf", "epub"]);
var sleep = (ms) => new Promise((r) => window.setTimeout(r, ms));
var SendToRemarkablePlugin = class extends import_obsidian2.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULTS;
    this.cloud = null;
  }
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new SettingsTab(this.app, this));
    this.addRibbonIcon("tablet", "Send current note to reMarkable", () => {
      const file = this.app.workspace.getActiveFile();
      if (file && SENDABLE.has(file.extension)) void this.send(file);
      else new import_obsidian2.Notice("Open a note, PDF or EPUB to send it to reMarkable.");
    });
    this.addCommand({
      id: "send-current-note",
      name: "Send current note to reMarkable",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file || !SENDABLE.has(file.extension)) return false;
        if (!checking) void this.send(file);
        return true;
      }
    });
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!(file instanceof import_obsidian2.TFile) || !SENDABLE.has(file.extension)) return;
        menu.addItem(
          (item) => item.setTitle("Send to reMarkable").setIcon("tablet").onClick(() => void this.send(file))
        );
      })
    );
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  async connect(code) {
    this.settings.deviceToken = await registerDevice(code);
    this.cloud = null;
    await this.saveSettings();
  }
  async disconnect() {
    this.settings.deviceToken = "";
    this.cloud = null;
    await this.saveSettings();
  }
  async send(file) {
    if (!this.settings.deviceToken) {
      new import_obsidian2.Notice("Connect your reMarkable account first: Settings \u2192 Send to reMarkable.");
      return;
    }
    const progress = new import_obsidian2.Notice(`Sending \u201C${file.basename}\u201D to reMarkable\u2026`, 0);
    try {
      let bytes;
      let mime;
      if (file.extension === "md") {
        const epub = await this.noteToEpub(file);
        bytes = epub.buffer.slice(epub.byteOffset, epub.byteOffset + epub.byteLength);
        mime = "application/epub+zip";
      } else {
        bytes = await this.app.vault.readBinary(file);
        mime = file.extension === "pdf" ? "application/pdf" : "application/epub+zip";
      }
      this.cloud ?? (this.cloud = new RemarkableCloud(this.settings.deviceToken));
      await this.cloud.upload(file.basename, bytes, mime);
      progress.hide();
      new import_obsidian2.Notice(`Sent \u201C${file.basename}\u201D. It appears once your tablet syncs.`);
    } catch (err2) {
      progress.hide();
      console.error("Send to reMarkable failed", err2);
      const msg = err2 instanceof Error ? err2.message : String(err2);
      new import_obsidian2.Notice(
        err2 instanceof CloudError ? msg : `Could not send \u201C${file.basename}\u201D: ${msg}`,
        1e4
      );
    }
  }
  async noteToEpub(file) {
    const raw = await this.app.vault.cachedRead(file);
    const markdown = raw.slice((0, import_obsidian2.getFrontMatterInfo)(raw).contentStart);
    const host = document.body.createDiv({ cls: "markdown-rendered" });
    host.setCssStyles({ position: "fixed", left: "-10000px", top: "0", width: "800px" });
    const component = new import_obsidian2.Component();
    component.load();
    try {
      await import_obsidian2.MarkdownRenderer.render(this.app, markdown, host, file.path, component);
      await this.waitForEmbeds(host);
      const images = await packageImages(host, (img) => this.loadImage(img, file.path));
      cleanDom(host);
      if (this.settings.addTitleHeading) {
        const first = host.querySelector("h1");
        const alreadyTitled = first !== null && first.textContent?.trim().toLowerCase() === file.basename.trim().toLowerCase();
        if (!alreadyTitled) {
          const h1 = document.createElement("h1");
          h1.textContent = file.basename;
          host.prepend(h1);
        }
      }
      return buildEpub({
        title: file.basename,
        author: this.settings.author,
        language: this.settings.language,
        bodyXhtml: toXhtml(host, new XMLSerializer()),
        images,
        fontSizePercent: this.settings.fontSizePercent
      });
    } finally {
      component.unload();
      host.remove();
    }
  }
  /** Embedded notes and images load after render() resolves; give them a moment. */
  async waitForEmbeds(host) {
    const deadline = Date.now() + 3e3;
    await sleep(100);
    while (Date.now() < deadline && host.querySelector(".internal-embed:not(.is-loaded)") !== null) {
      await sleep(100);
    }
  }
  async loadImage(img, sourcePath) {
    const src = img.getAttribute("src") ?? "";
    const linktext = img.closest(".internal-embed")?.getAttribute("src");
    if (linktext) {
      const target = this.app.metadataCache.getFirstLinkpathDest((0, import_obsidian2.getLinkpath)(linktext), sourcePath);
      const mime = target ? mimeForExtension(target.extension) : void 0;
      if (target && mime) {
        return { data: new Uint8Array(await this.app.vault.readBinary(target)), mime };
      }
    }
    if (/^https?:/i.test(src)) {
      const resp2 = await (0, import_obsidian2.requestUrl)({ url: src, throw: false });
      if (resp2.status >= 400) return null;
      const mime = resp2.headers["content-type"] ?? resp2.headers["Content-Type"] ?? "";
      return { data: new Uint8Array(resp2.arrayBuffer), mime };
    }
    if (!src) return null;
    const resp = await fetch(src);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    const ext = src.split("?")[0].split(".").pop() ?? "";
    return {
      data: new Uint8Array(await blob.arrayBuffer()),
      mime: blob.type || mimeForExtension(ext) || ""
    };
  }
};
var SettingsTab = class extends import_obsidian2.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    if (this.plugin.settings.deviceToken) {
      new import_obsidian2.Setting(containerEl).setName("reMarkable account").setDesc(
        "Connected. Disconnecting forgets the access token stored in this vault; to revoke it completely, also remove the device in your reMarkable account."
      ).addButton(
        (b) => b.setButtonText("Disconnect").onClick(async () => {
          await this.plugin.disconnect();
          this.display();
        })
      );
    } else {
      let code = "";
      const setting = new import_obsidian2.Setting(containerEl).setName("Connect reMarkable account");
      setting.descEl.appendText("Get a one-time code at ");
      setting.descEl.createEl("a", { text: "my.remarkable.com", href: CONNECT_URL });
      setting.descEl.appendText(" and paste it here. The resulting access token is saved in this plugin's data.json inside your vault.");
      setting.addText(
        (t) => t.setPlaceholder("abcdefgh").onChange((v) => {
          code = v;
        })
      ).addButton(
        (b) => b.setButtonText("Connect").setCta().onClick(async () => {
          b.setDisabled(true);
          try {
            await this.plugin.connect(code);
            new import_obsidian2.Notice("Connected to reMarkable.");
          } catch (err2) {
            new import_obsidian2.Notice(err2 instanceof Error ? err2.message : String(err2), 1e4);
          }
          this.display();
        })
      );
    }
    new import_obsidian2.Setting(containerEl).setName("Add note title as heading").setDesc("Put the note's file name at the top, unless the note already starts with it.").addToggle(
      (t) => t.setValue(this.plugin.settings.addTitleHeading).onChange(async (v) => {
        this.plugin.settings.addTitleHeading = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName("Base text size").setDesc("Starting size in percent. You can still change text size on the tablet.").addSlider(
      (s) => s.setLimits(80, 160, 10).setValue(this.plugin.settings.fontSizePercent).setDynamicTooltip().onChange(async (v) => {
        this.plugin.settings.fontSizePercent = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName("Author").setDesc("Shown as the document's author on the tablet.").addText(
      (t) => t.setValue(this.plugin.settings.author).onChange(async (v) => {
        this.plugin.settings.author = v.trim() || DEFAULTS.author;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName("Language code").setDesc("Language of your notes, e.g. en or pl. Used for the EPUB's metadata.").addText(
      (t) => t.setValue(this.plugin.settings.language).onChange(async (v) => {
        this.plugin.settings.language = v.trim() || DEFAULTS.language;
        await this.plugin.saveSettings();
      })
    );
  }
};
