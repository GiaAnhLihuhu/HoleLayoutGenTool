// io/unity-level.js — Xuất Level JSON đúng định dạng Unity (ScriptableObject Watermelon.HoleEmAll.Level).
// Import trong Unity: chọn Level asset → Import from JSON, hoặc Tools > Batch Level JSON Importer (JsonUtility.FromJsonOverwrite).
// Đủ 9 key theo thứ tự khai báo trong Level.cs; enum ghi bằng số; hố spawn ở (0,0,0).
import { $, esc } from '../core/dom.js';
import { rad } from '../core/math.js';
import { S } from '../core/state.js';
import { num } from '../data/brief-parse.js';
import { fillerId, levelName } from '../data/catalog.js';
import { BSCALE } from '../gen/layout-util.js';
import { slotsOf } from '../gen/patterns.js';
import { showModal } from '../ui/modal.js';
import { save } from './download.js';
import { overlapCount } from '../sim/overlap.js';
import { fixOverlaps } from '../ui/overlap-fix.js';

/** enum CategoryType (_Project/Scripts/Generated/CategoryType.cs), đọc từ Unity ngày 2026-12-07. */
export const CATEGORY = { None: 0, Beach: 1, BearFavorite: 2, Breads: 3, Breakfast: 4, Cakes: 5, Camping: 6, Common: 7, Desserts: 8, Drinks: 9, Farm: 10, FastFood: 11, Fruits: 12, JapaneseFood: 13, Knitting: 14, Obstacles: 15, Office: 16, Retrogames: 17, Secretgarden: 18, Toys: 19, TreeFlower: 20, Tropical: 21, Undersea: 22, Valentine: 23, Vegetables: 24, Word: 25, Xmas: 26, Fitness: 27, Universal: 28, Easter: 29, Fashion: 30, Holefood: 31, Disco: 32, Fruits2: 33, Bath: 34, BrickToys: 35, Egypt: 36, Garage: 37, Museum: 38, Artclass: 39, Bedroom: 40, Cosmetic: 41, Skiing: 42, USA: 43, Sport: 44, Hospital: 45, Film: 46, Ailen: 47, Fairytale: 48, Halloween2026: 49, BearLeague: 50, Bearleague_01: 51 };

/** ID của các MapTheme trong HEAProjectData/Resources/MapThemes, nhóm theo database (đọc từ Unity ngày 2026-12-07). */
export const MAP_THEMES = {
  Ailen: ['Ailen_v1', 'Ailen_v2', 'Ailen_v3'], Artclass: ['Artclass_v1', 'Artclass_v2', 'Artclass_v3'], Bath: ['Bath_01', 'Bath_02', 'Bath_03', 'Bath_04'],
  Beach: ['Beach'], Bedroom: ['Bedroom_v1', 'Bedroom_v2', 'Bedroom_v3'], Bonus: ['Bonus'], Breads: ['Breads'], Breakfast: ['Breakfast', 'Breakfast_v2'],
  BrickToys: ['BrickToys', 'BrickToys_v2', 'BrickToys_v3', 'BrickToys_v4'], Cakes: ['Cakes', 'Cakes_v1', 'Cakes_v2'], Camping: ['Camping', 'Camping_v1', 'Camping_v2'],
  Catworld: ['Catworld_v1', 'Catworld_v2', 'Catworld_v3'], Construction: ['Construction_v1', 'Construction_v2', 'Construction_v3'], Cosmetic: ['Cosmetic_v1', 'Cosmetic_v2'],
  Default: ['Default'], Desserts: ['Desserts'], Disco: ['Disco', 'Disco1', 'Disco2'], Drinks: ['Drinks'], Easter: ['Easter'], Egypt: ['Egypt_v1', 'Egypt_v2'],
  Fairytale: ['Fairytale_v1'], Farm: ['Farm', 'Farm_2'], Fashion: ['Fashion_1', 'Fashion_2', 'Fashion_3'], FastFood: ['Fast Food'], Film: ['Film_v1', 'Film_v2', 'Film_v3'],
  Fitness: ['Fitness_1', 'Fitness_2', 'Fitness_3'], Fruits: ['Fruits'], Garage: ['Garage', 'Garage_v2', 'Garage_v3'], Halloween2026: ['HLW2026'],
  Hospital: ['Hospital_v1', 'Hospital_v2', 'Hospital_v3'], JapaneseFood: ['Japanese Food', 'Japanese Food 2'], Jura: ['Jura_v1', 'Jura_v2', 'Jura_v3'],
  Knitting: ['Knitting_1', 'Knitting_2'], Museum: ['Museum_01', 'Museum_02'], Office: ['Office'], Retrogames: ['Retrogames', 'Retrogames_v2'],
  Secretgarden: ['Secretgarden', 'Secretgarden_v2'], Skiing: ['Skiing_v1', 'Skiing_v2'], Sport: ['Sport_v1', 'Sport_v2', 'Sport_v3'], Toys: ['Toys_01', 'Toys_02'],
  Tropical: ['Tropical'], Undersea: ['Undersea', 'Undersea_v1', 'Undersea_v2'], Universal: ['Universal'], USA: ['USA_v1', 'USA_v2'],
  Valentine: ['Valentine', 'Valentine_v2', 'Valentine_v3'], Vegetables: ['Vegetables', 'Vegetables_v2'], Xmas: ['EventXmas', 'EventXmas1', 'EventXmas2'],
};
/** Theme catalog không có MapTheme cùng tên → dùng theme gần nhất. */
const THEME_ALIAS = { Fruits2: 'Fruits', Holefood: 'Fruits', BearFavorite: 'Default', Common: 'Default', Obstacles: 'Default', TreeFlower: 'Secretgarden', Word: 'Default' };
export const allMapThemes = () => Object.values(MAP_THEMES).flat();
export const defaultMapTheme = theme => (MAP_THEMES[theme] || MAP_THEMES[THEME_ALIAS[theme]] || MAP_THEMES.Default)[0];

/** Tag trong brief → enum LevelDifficulty (0 Normal, 1 Hard, 2 Super). */
export const DIFFICULTY = { Relief: 0, Bonus: 0, Normal: 0, Hard: 1, 'Super Hard': 2, Extreme: 2 };

const v3 = (x, y, z) => ({ x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) });

/** Dựng object Level JSON. Trả { level, report } — report để hiện trong hộp thoại trước khi tải. */
export function unityLevel(opt = {}) {
  const L = S.L, B = S.brief;
  const rot = opt.rot ?? (num($('#expRot').value) | 0);
  const a = rad(rot), ca = Math.cos(a), sa = Math.sin(a);
  const T = (x, z) => { const dx = x - L.spawn.x, dz = z - L.spawn.z; return [dx * ca - dz * sa, dx * sa + dz * ca]; };
  const filler = t => fillerId(B, t);
  const report = { fillers: new Map(), missing: new Map(), stacked: 0 };
  const props = [];
  for (const c of L.clumps) {
    if (c.kind === 'bomb' || c.kind === 'haz') continue;
    for (const s of slotsOf(c)) {
      let id = s.oid || (s.r[0] === 'G' ? B.goals[+s.r.slice(1) - 1]?.id : s.r[0] === 'S' ? B.sup[+s.r.slice(1) - 1]?.id : null);
      if (!id) { id = filler(s.t); if (id) report.fillers.set(id, (report.fillers.get(id) || 0) + 1); }
      if (!id || !S.byId.has(id)) { const k = id || `(trống, size ${s.t})`; report.missing.set(k, (report.missing.get(k) || 0) + 1); continue; }
      const [x, z] = T(s.x, s.z);
      const y = s.l ? s.l * (S.byId.get(id).h || 1) : 0;
      if (s.l) report.stacked++;
      props.push({ propUniqueID: id, position: v3(x, y, z), rotation: v3(0, +((((s.ya || 0) - rot) % 360 + 360) % 360).toFixed(1), 0) });
    }
  }
  const specialProps = L.clumps.filter(c => c.kind === 'bomb').map(c => {
    const [x, z] = T(c.cx, c.cz); const k = BSCALE[c.size] || 1;
    return { propUniqueID: 'Bomb', position: v3(x, 0, z), rotation: v3(0, 0, 0), scaleSize: v3(k, k, k) };
  });
  const placed = new Map(); props.forEach(p => placed.set(p.propUniqueID, (placed.get(p.propUniqueID) || 0) + 1));
  const goals = B.goals.filter(g => g.id && placed.has(g.id)).map(g => g.id);
  report.droppedGoals = B.goals.filter(g => g.id && !placed.has(g.id)).map(g => g.id);
  report.goalCount = goals.map(id => [id, placed.get(id)]);
  const theme = opt.mapThemeID || defaultMapTheme(B.theme);
  const level = {
    categoryType: CATEGORY[B.theme] ?? 0,
    timer: +(num(B.timer) || 120),
    levelDifficulty: DIFFICULTY[B.tag] ?? 0,
    gameMode: 0,
    mapThemeID: theme,
    goalsUniqueIDs: goals,
    goalMechanicTypes: goals.map(() => 0),
    props,
    specialProps,
  };
  return { level, report };
}

/** Nút "Unity JSON": hộp thoại xác nhận (map theme, tóm tắt, cảnh báo) rồi tải L{level}_unity.json. */
export function exportUnity() {
  if (!S.L || !S.brief) return;
  const B = S.brief;
  const list = allMapThemes(); const def = defaultMapTheme(B.theme);
  const render = () => {
    const { level, report } = unityLevel({ mapThemeID: $('#uTheme')?.value || def });
    const warn = []; const ov = overlapCount(S.L);
    if (report.missing.size) warn.push(`Bỏ ${[...report.missing.values()].reduce((a, b) => a + b, 0)} slot vì ID không có trong catalog: ${[...report.missing.keys()].map(esc).join(', ')}`);
    if (report.droppedGoals.length) warn.push(`Goal không có trên map nên Unity sẽ xoá: ${report.droppedGoals.map(esc).join(', ')}`);
    if (!(B.theme in CATEGORY)) warn.push(`Theme “${esc(B.theme)}” không có trong CategoryType, ghi categoryType = 0.`);
    const fill = [...report.fillers].map(([id, n]) => `${esc(id)} ×${n}`).join(', ');
    $('#uSum').innerHTML = `<table class="t"><tbody>
      <tr><td>categoryType</td><td>${level.categoryType} (${esc(B.theme)})</td></tr>
      <tr><td>levelDifficulty</td><td>${level.levelDifficulty} (tag ${esc(B.tag || '—')})</td></tr>
      <tr><td>timer</td><td>${level.timer} s</td></tr>
      <tr><td>Goal</td><td>${report.goalCount.map(([id, n]) => `${esc(id)} ×${n}`).join(' · ') || '—'}</td></tr>
      <tr><td>props</td><td>${level.props.length}${report.stacked ? ` (${report.stacked} object xếp tầng)` : ''}</td></tr>
      <tr><td>specialProps</td><td>${level.specialProps.length} bomb</td></tr>
      ${fill ? `<tr><td>Filler</td><td>${fill}</td></tr>` : ''}
      <tr><td>Đè nhau</td><td>${ov ? `<b style="color:var(--red)">${ov} cặp object đè nhau</b> <button id="uFix" style="min-height:26px;padding:1px 8px;font-size:12px" data-tip="Đẩy các object đè nhau ra cho vừa chạm (kích thước collider đo trong Unity). Cụm bị dời chuyển sang dạng sửa tay.">Gỡ đè</button>` : '<span style="color:var(--ok)">không có</span>'}</td></tr>
    </tbody></table>${warn.length ? `<p style="color:var(--yel)">${warn.join('<br>')}</p>` : ''}`;
    const fx = $('#uFix'); if (fx) fx.onclick = () => { fixOverlaps(); render(); };
    return level;
  };
  showModal(`<h3>Xuất Level JSON cho Unity</h3>
    <p class="mu sm">Trong Unity: chọn Level asset → <b>Import from JSON</b>, hoặc <b>Tools › Batch Level JSON Importer</b>. Hố spawn ở (0,0,0).</p>
    <label class="sm" data-tip="ID của MapTheme (HEAProjectData/Resources/MapThemes). Quyết định màu nền, tường, biển.">mapThemeID
      <select id="uTheme">${list.map(t => `<option ${t === def ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <div id="uSum" style="margin-top:10px"></div>
    <div class="row" style="margin-top:12px"><button class="pri" id="uGo">Tải ${esc(levelName(B))}_unity.json</button><button id="mNo">Đóng</button></div>`);
  render();
  $('#uTheme').onchange = render;
  $('#uGo').onclick = async () => {
    const level = render();
    const js = JSON.stringify(level, null, 4); const fn = `${levelName(B)}_unity.json`;
    if (await save(fn, js, 'application/json')) $('#modal').hidden = true;
    else showModal(`<h3>${esc(fn)}</h3><p class="mu">Trình xem này không cho tải file. Copy JSON bên dưới.</p><textarea style="min-height:300px" readonly>${esc(js)}</textarea><div class="row" style="margin-top:8px"><button id="mNo">Đóng</button></div>`, js);
  };
}
