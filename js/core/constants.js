// core/constants.js — Hằng số thiết kế: footprint mặc định, bảng income, màu goal, tag, mật độ, spawn, template, toán tử pattern.
import { PI } from './math.js';

export const FP0 = [0, 1.13, 2.31, 2.91, 3.78, 4.40, 5.49, 6.58, 7.57, 8.69, 9.84, 11.41];
export const INC = [0, 1, 3, 3, 9, 9, 15, 15, 20, 20, 25, 25];
export const GCOL = { G1: '#e5383b', G2: '#f48c06', G3: '#2a9d47', G4: '#1f6feb', G5: '#8e44ad' };
export const TAGS = ['Relief', 'Bonus', 'Normal', 'Hard', 'Super Hard', 'Extreme'];
export const DENS = { Relief: .30, Bonus: .30, Normal: .35, Hard: .40, 'Super Hard': .45, Extreme: .45 };
export const COST0 = [0, 10, 30, 60, 110, 180, 270, 380, 520, 700, 900];
export const SPAWNS = [['center', 'Giữa'], ['edgeS', 'Mép dưới'], ['edgeN', 'Mép trên'], ['edgeW', 'Mép trái'], ['edgeE', 'Mép phải'], ['cornerSW', 'Góc dưới-trái'], ['cornerSE', 'Góc dưới-phải'], ['cornerNW', 'Góc trên-trái'], ['cornerNE', 'Góc trên-phải'], ['offset', 'Lệch tâm'], ['free', 'Tự do']];
export const PHI = { center: -PI / 2, free: -PI / 2, offset: -PI / 2, edgeS: PI / 2, edgeN: -PI / 2, edgeW: 0, edgeE: PI, cornerSW: PI / 4, cornerSE: 3 * PI / 4, cornerNW: -PI / 4, cornerNE: -3 * PI / 4 };
export const TPL = { triad: 'Tam giác', quad: 'Tứ giác', diag: 'Trục chéo', mandala: 'Mandala', city: 'Khu phố', river: 'Sông chữ S', frame: 'Khung + lõi', archi: 'Quần đảo (Relief)' };
export const COMPAT = { c: ['triad', 'quad', 'mandala', 'city', 'frame'], e: ['triad', 'river', 'city', 'quad'], k: ['diag', 'triad', 'river', 'city'] };
export const OPENS = { ring: 'Tròn', dring: 'Vòng đôi', square: 'Vuông', diamond: 'Thoi', hex: 'Lục giác', star: 'Sao', flower: 'Hoa', sunburst: 'Sunburst', swirl: 'Xoắn' };
export const PN = { ring: 'Ring', dring: 'Double ring', conc: 'Concentric', grid: 'Grid block', checker: 'Checkerboard', rows: 'Rows', diag: 'Diagonal lines', tri: 'Triangle / V', arc: 'Arc / wave', frame: 'Border frame', spiral: 'Spiral', clusters: 'Clusters 3-4', spread: 'Spread singly', flower: 'Flower', sunburst: 'Sunburst', pile: 'Pile', bubble: 'Bubble', diamond: 'Diamond', cross: 'Cross', hex: 'Hexagon', striped: 'Striped bars', star: 'Star', heart: 'Heart', tower: 'Tower', poly: 'Path', ringR: 'Ring (fixed radius)', polyR: 'Polygon ring', raysR: 'Rays', frameR: 'Square frame', triR: 'Triangle frame', bagua: 'Bát quái', diamondR: 'Diamond frame', dfill: 'Diamond fill', lanes: 'Lanes', line: 'Line', bricks: 'Bricks', mask: 'Shape mask', open: 'Vòng mở màn', bomb: 'Bomb', haz: 'Hazard' };
export const FAM = { round: ['ring', 'dring', 'conc', 'flower', 'sunburst', 'arc', 'spiral', 'pile', 'bubble'], angular: ['grid', 'frame', 'diamond', 'cross', 'hex', 'striped', 'rows', 'tri', 'diag'], draw: ['star', 'heart'] };
export const famOf = p => FAM.round.includes(p) ? 'round' : FAM.angular.includes(p) || p === 'checker' ? 'angular' : FAM.draw.includes(p) ? 'draw' : 'other';
export const MINN = { flower: 15, sunburst: 16, conc: 16, bubble: 12, star: 20, heart: 20, frame: 8, diamond: 8, cross: 9, hex: 7, striped: 9, dring: 12, spiral: 10, checker: 8, diag: 8, rows: 6, arc: 6 };
export const OPTIP = { cut: 'Cắt bớt: ring thành cung 270°, khung thành cổng, grid khoét lõi.', morph: 'Đổi dạng: ring thành lục giác, tam giác thành chữ V.', inter: 'Xen kẽ: một nửa số object (xen từng cái dọc mỗi đường, và xen giữa các đường kề nhau — lưới thành bàn cờ) dùng object khác do bạn chọn, cùng size hay khác size đều được. Bấm để chọn object xen.', jitter: 'Rung nhẹ vị trí ±15% (chỉ cho Pile, Bubble).' };
export const OPS = { cut: 'Cắt (V3)', morph: 'Morph (V7)', inter: 'Xen kẽ', jitter: 'Jitter (V11)' };
export const OPSFOR = { ring: ['cut', 'morph', 'inter'], dring: ['morph', 'inter'], grid: ['cut', 'inter'], pile: ['jitter', 'inter'], bubble: ['jitter'], frame: ['cut', 'inter'], arc: ['inter'], tri: ['morph', 'inter'], conc: ['inter'], rows: ['inter'], hex: ['inter'], flower: ['inter'], sunburst: ['inter'], spiral: ['inter'], diamond: ['inter'], cross: ['inter'], striped: ['inter'] };
export const DCOL = ['#7aa6c2', '#e3a76f', '#8fbf8a', '#c99ad6', '#e6c35c', '#88c9c0', '#d98f8f'];
export const DNAME = ['Mở màn', 'Khu 1', 'Khu 2', 'Khu 3', 'Khu 4', 'Khu 5', 'Khu 6'];
