// ENG_03. Which line is nearest to each of many points? The same sums as nearest.ts, in the same order, so the answers are equal to the last bit.
// Built by build.mjs. No library, one memory, which grows on request.
#define EXPORT(name) __attribute__((export_name(name)))
extern unsigned char __heap_base;

/** Room for `bytes` after the program's own data, or 0 when memory cannot grow that far. What was there before stays. */
EXPORT("reserve") unsigned reserve(unsigned bytes) {
  unsigned from = ((unsigned)&__heap_base + 15) & ~15u, have = __builtin_wasm_memory_size(0);
  unsigned long long need = ((unsigned long long)from + bytes + 65535) >> 16;
  if (need > 65536) return 0;
  if (need > have && __builtin_wasm_memory_grow(0, (unsigned)need - have) == (unsigned long)-1) return 0;
  return from;
}
/** Does almost nothing, to time a call. */
EXPORT("add") int add(int a, int b) { return a + b; }

static inline double away(const double *ax, const double *az, const double *dx, const double *dz, const double *k, int i, double x, double z) {
  double px = x - ax[i], pz = z - az[i], t = (px * dx[i] + pz * dz[i]) * k[i];
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  double ex = px - t * dx[i], ez = pz - t * dz[i];
  return ex * ex + ez * ez;
}
/** Every point against every line. `lines` holds five columns of n numbers: ax, az, dx, dz and 1 / length². */
EXPORT("scan") void scan(const double *lines, int n, const double *points, int m, double *far, int *which) {
  const double *ax = lines, *az = ax + n, *dx = az + n, *dz = dx + n, *k = dz + n;
  for (int p = 0; p < m; p++) {
    double x = points[2 * p], z = points[2 * p + 1], best = __builtin_inf();
    int won = -1, i = 0;
#ifdef __wasm_simd128__
    typedef double two __attribute__((vector_size(16)));
    typedef double two_u __attribute__((vector_size(16), aligned(8)));
    typedef long long mask __attribute__((vector_size(16)));
    const two X = {x, x}, Z = {z, z}, zero = {0, 0}, one = {1, 1};
    two low = {best, best};
    mask at = {-1, -1}, now = {0, 1};
    for (; i + 1 < n; i += 2, now += 2) {
      two DX = *(const two_u *)(dx + i), DZ = *(const two_u *)(dz + i), px = X - *(const two_u *)(ax + i), pz = Z - *(const two_u *)(az + i);
      two t = (px * DX + pz * DZ) * *(const two_u *)(k + i);
      mask below = t < zero, above = t > one;
      t = (two)(((mask)t & ~below & ~above) | ((mask)one & above));
      two ex = px - t * DX, ez = pz - t * DZ, e = ex * ex + ez * ez;
      mask less = e < low;
      low = (two)(((mask)e & less) | ((mask)low & ~less));
      at = (now & less) | (at & ~less);
    }
    // The first of equal lines wins, as in the plain loop.
    int second = low[1] < low[0] || (low[1] == low[0] && at[1] < at[0]);
    best = low[second];
    won = (int)at[second];
#endif
    for (; i < n; i++) {
      double e = away(ax, az, dx, dz, k, i, x, z);
      if (e < best) { best = e; won = i; }
    }
    far[p] = best;
    which[p] = won;
  }
}
/** Only the lines listed for the square of each point. Points must lie on the grid. */
EXPORT("cells") void cells(const double *lines, int n, const int *first, const int *list, double x0, double z0, double side, int wide, const double *points, int m, double *far, int *which) {
  const double *ax = lines, *az = ax + n, *dx = az + n, *dz = dx + n, *k = dz + n;
  for (int p = 0; p < m; p++) {
    double x = points[2 * p], z = points[2 * p + 1], best = __builtin_inf();
    int won = -1, c = (int)((z - z0) / side) * wide + (int)((x - x0) / side);
    for (int j = first[c], end = first[c + 1]; j < end; j++) {
      double e = away(ax, az, dx, dz, k, list[j], x, z);
      if (e < best) { best = e; won = list[j]; }
    }
    far[p] = best;
    which[p] = won;
  }
}
