/**
 * HỒNG ANH TOEIC: máy chủ dữ liệu, bản 1.1
 * Gắn với Google Sheet HongAnhToeicDB. Giao diện nằm ở GitHub Pages và chỉ gọi vào đây khi có đúng mã học.
 * Không có mật khẩu hay khóa nào viết trong tệp này: mã học và khóa Gemini nằm trong Thuộc tính tập lệnh.
 *
 * Tab TIEN_DO : mỗi dòng một mục đang học, máy nào sửa sau cùng thì lấy bản đó. Không sửa tay.
 * Tab BANG_HOC: tổng hợp theo ngày để chị xem.
 * Tab MA_HOC  : mã học và cách dùng.
 */
const LINK_APP = 'https://anhhdhrm123.github.io/honganhtoeic/';
const TAB = 'TIEN_DO', TAB_NGAY = 'BANG_HOC', TAB_MA = 'MA_HOC';
const COT = ['khoa', 'bang', 'muc', 'sua_luc', 'so_thu_tu', 'noi_dung', 'noi_dung_2', 'noi_dung_3', 'may', 'gio_ghi'];
const O_TOI_DA = 45000; // một ô Google Sheet chứa tối đa 50.000 ký tự
const MO_HINH = { nhanh: ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-flash-latest'], ky: ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-flash-lite-latest'] };

/* ===== Cài đặt: chạy hàm này một lần ===== */
function caiDat() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), P = PropertiesService.getScriptProperties();
  let sh = ss.getSheetByName(TAB);
  if (!sh) {
    sh = ss.insertSheet(TAB);
    sh.getRange(1, 1, 1, COT.length).setValues([COT]).setFontWeight('bold').setBackground('#0b1738').setFontColor('#efda9f');
    sh.setFrozenRows(1);
    sh.getRange('A:C').setNumberFormat('@');
    sh.getRange('F:I').setNumberFormat('@');
    sh.getRange('D:E').setNumberFormat('0');
    sh.getRange('F:H').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  }
  if (!P.getProperty('SEQ')) P.setProperty('SEQ', '0');
  if (!P.getProperty('MA_HOC')) P.setProperty('MA_HOC', maMoi_());
  veBangHoc_([]);
  ghiMa_(P.getProperty('MA_HOC'));
  const thua = ss.getSheets().filter(s => /^(Trang tính|Sheet) ?1$/.test(s.getName()) && s.getLastRow() === 0);
  if (thua.length && ss.getSheets().length > 1) ss.deleteSheet(thua[0]);
  return 'Đã cài xong. Mã học nằm ở tab ' + TAB_MA + '.';
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Hồng Anh TOEIC')
    .addItem('Dán khóa Gemini', 'danKhoaGemini')
    .addItem('Gỡ khóa Gemini', 'goKhoaGemini')
    .addSeparator()
    .addItem('Làm mới bảng học', 'lamMoiBang')
    .addItem('Đổi mã học (các máy cũ phải nhập lại)', 'doiMaTay')
    .addToUi();
}
function lamMoiBang() { veBangHoc_(docHet_().V); }
function doiMaTay() { const m = maMoi_(); PropertiesService.getScriptProperties().setProperty('MA_HOC', m); ghiMa_(m); }

/* ===== Khóa Gemini: chị tự dán, chỉ nằm trong Thuộc tính tập lệnh ===== */
function danKhoaGemini() {
  const ui = SpreadsheetApp.getUi(), P = PropertiesService.getScriptProperties(), cu = P.getProperty('GEMINI_API_KEY');
  const r = ui.prompt('Dán khóa Gemini', 'Lấy khóa ở aistudio.google.com/apikey, bấm Create API key, sao chép rồi dán vào ô dưới. Khóa chỉ lưu trong Apps Script của chị, không ghi vào bảng.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const khoa = r.getResponseText().replace(/\s+/g, '');
  if (!/^[A-Za-z0-9_.\-]{30,}$/.test(khoa)) { ui.alert('Chuỗi vừa dán không giống khóa Gemini. Khóa thường bắt đầu bằng AQ. hoặc AIza, chị sao chép lại cả chuỗi nhé.'); return; }
  P.setProperty('GEMINI_API_KEY', khoa);
  try {
    const k = thuKhoa_(P);
    ui.alert('Đã nối Gemini', 'Gemini trả lời: ' + k.chu.trim().slice(0, 120) + '\n\nMở lại app là thấy mục Nói tự do với Gemini.', ui.ButtonSet.OK);
  } catch (x) {
    if (x.maLoi === 'het_luot' || x.maLoi === 'ai_ban') { ui.alert('Đã lưu khóa', 'Khóa đúng nhưng Gemini đang bận hoặc hết lượt. Chị thử lại sau trong app.', ui.ButtonSet.OK); return; }
    if (cu) P.setProperty('GEMINI_API_KEY', cu); else P.deleteProperty('GEMINI_API_KEY');
    ui.alert('Chưa nối được', x.maLoi === 'khoa_moi' ? 'Google từ chối loại khóa này trên tài khoản của chị. Chị vào AI Studio tạo khóa trong một dự án khác rồi dán lại.' : 'Google báo khóa không dùng được. Chị kiểm tra đã sao chép đủ chưa.\n\n' + String(x.message || '').slice(0, 200), ui.ButtonSet.OK);
  }
}
function goKhoaGemini() { PropertiesService.getScriptProperties().deleteProperty('GEMINI_API_KEY'); SpreadsheetApp.getUi().alert('Đã gỡ khóa Gemini. Các bài soạn sẵn vẫn chạy bình thường.'); }
const thuKhoa_ = P => goiGemini_({ contents: [{ role: 'user', parts: [{ text: 'Say hello to an English learner in one short, friendly sentence.' }] }], generationConfig: { temperature: .8, maxOutputTokens: 1024 } }, MO_HINH.nhanh, P);

/* ===== Cửa vào ===== */
function doGet() {
  return HtmlService.createHtmlOutput('<div style="font:17px/1.6 sans-serif;max-width:520px;margin:12vh auto;padding:24px;text-align:center"><h1 style="font-size:26px">Hồng Anh TOEIC</h1><p>Đây là máy chủ dữ liệu. App nằm ở địa chỉ khác để dùng được mic.</p><p><a target="_top" href="' + LINK_APP + '" style="display:inline-block;background:#0b1738;color:#efda9f;padding:14px 28px;border-radius:14px;text-decoration:none">Mở app</a></p></div>')
    .setTitle('Hồng Anh TOEIC').addMetaTag('viewport', 'width=device-width,initial-scale=1');
}

function doPost(e) {
  let r;
  try { r = JSON.parse(e.postData.contents); } catch (x) { return tra_({ ok: 0, loi: 'sai_dinh_dang' }); }
  const P = PropertiesService.getScriptProperties(), ma = P.getProperty('MA_HOC');
  if (!ma) return tra_({ ok: 0, loi: 'chua_cai' });
  if (chuan_(r.ma) !== chuan_(ma)) { Utilities.sleep(700); return tra_({ ok: 0, loi: 'sai_ma' }); }
  try {
    if (r.lenh === 'dong_bo') return tra_(dongBo_(r, P));
    if (r.lenh === 'kiem_tra') return tra_({ ok: 1, seq: soTT_(P), ai: P.getProperty('GEMINI_API_KEY') ? 1 : 0, bang: SpreadsheetApp.getActiveSpreadsheet().getUrl(), gio: Date.now() });
    if (r.lenh === 'doi_ma') { const m = maMoi_(); P.setProperty('MA_HOC', m); ghiMa_(m); return tra_({ ok: 1, ma: m }); }
    if (r.lenh === 'ai') return tra_(hoiAI_(r, P));
    if (r.lenh === 'thu_khoa') return tra_(thuKhoa_(P));
    if (r.lenh === 'chep_loi') return tra_(chepLoi_(r, P));
    return tra_({ ok: 0, loi: 'khong_ro_lenh' });
  } catch (x) {
    console.error(x);
    return tra_({ ok: 0, loi: x.maLoi || 'may_chu', chi_tiet: String(x.message || x).slice(0, 300) });
  }
}
const tra_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const loi_ = (ma, chu) => { const x = new Error(chu || ma); x.maLoi = ma; return x; };
const soTT_ = P => Number(P.getProperty('SEQ')) || 0;

/* ===== Mã học ===== */
const chuan_ = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function maMoi_() {
  const chu = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ I, L, O, 0, 1 cho khỏi nhầm
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Date.now());
  const s = b.slice(0, 10).map(x => chu[(x + 256) % chu.length]).join('');
  return 'SEN-' + s.slice(0, 5) + '-' + s.slice(5);
}
function ghiMa_(m) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TAB_MA) || ss.insertSheet(TAB_MA, 0);
  sh.clear();
  sh.getRange(1, 1, 6, 2).setNumberFormat('@').setValues([
    ['Mã học', m],
    ['Link app', LINK_APP],
    ['Link vào thẳng', LINK_APP + '#ma=' + m],
    ['Cách dùng', 'Mở link app ở máy bất kỳ, nhập mã học một lần. Máy đó sẽ tự lấy tiến độ và tự lưu lên đây.'],
    ['Lưu ý', 'Ai có mã học đều xem và sửa được tiến độ của chị. Lộ mã thì vào menu Hồng Anh TOEIC, chọn Đổi mã học.'],
    ['Nói tự do', 'Muốn cô Hồng Anh trò chuyện tự do: dán khóa Gemini vào Cài đặt dự án, Thuộc tính tập lệnh, tên GEMINI_API_KEY.']
  ]);
  sh.getRange('A1:A6').setFontWeight('bold');
  sh.getRange('B1').setFontSize(18).setFontWeight('bold').setBackground('#0b1738').setFontColor('#efda9f');
  sh.setColumnWidth(1, 130).setColumnWidth(2, 620);
  sh.getRange('A1:B6').setWrap(true).setVerticalAlignment('middle');
}

/* ===== Đồng bộ ===== */
function docHet_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
  if (!sh) throw loi_('chua_cai');
  const n = Math.max(0, sh.getLastRow() - 1);
  return { sh, n, V: n ? sh.getRange(2, 1, n, COT.length).getValues() : [] };
}
/* r.tu: số thứ tự cuối cùng máy này đã nhận. r.gui: [[bang, muc, sua_luc, noi_dung], ...] */
function dongBo_(r, P) {
  const gui = Array.isArray(r.gui) ? r.gui.slice(0, 3000) : [], tu = Number(r.tu) || 0;
  let seq = soTT_(P);
  const ai = P.getProperty('GEMINI_API_KEY') ? 1 : 0;
  if (!gui.length && tu === seq) return { ok: 1, seq, ai, thay: [], gio: Date.now() };
  const khoa = LockService.getScriptLock();
  if (gui.length) khoa.waitLock(25000);
  try {
    const { sh, n, V } = docHet_();
    seq = soTT_(P);
    const vt = {}, may = String((r.may && r.may.ten) || '').slice(0, 60), sua = {}, vua = {}, bo = [], gio = new Date();
    V.forEach((h, i) => { vt[h[0]] = i; });
    let coNgay = false;
    gui.forEach(g => {
      const bang = String(g[0]).slice(0, 40), muc = String(g[1]).slice(0, 200), t = Number(g[2]) || 0, j = String(g[3] == null ? '' : g[3]), k = bang + '/' + muc;
      if (!t || !/^[a-z]+$/.test(bang)) return;
      if (j.length > 3 * O_TOI_DA) { bo.push(k); return; }
      const i = vt[k];
      if (i !== undefined && Number(V[i][3]) >= t) return;
      const h = [k, bang, muc, t, ++seq, j.slice(0, O_TOI_DA), j.slice(O_TOI_DA, 2 * O_TOI_DA), j.slice(2 * O_TOI_DA), may, gio];
      if (i === undefined) { vt[k] = V.length; V.push(h); } else { V[i] = h; if (i < n) sua[i] = 1; }
      vua[k] = seq;
      if (bang === 'days') coNgay = true;
    });
    const S = Object.keys(sua).map(Number), moi = V.length - n;
    if (S.length > 12) sh.getRange(2, 1, n, COT.length).setValues(V.slice(0, n));
    else S.forEach(i => sh.getRange(i + 2, 1, 1, COT.length).setValues([V[i]]));
    if (moi) {
      const can = V.length + 1 - sh.getMaxRows();
      if (can > 0) sh.insertRowsAfter(sh.getMaxRows(), can + 500);
      sh.getRange(n + 2, 1, moi, COT.length).setValues(V.slice(n));
    }
    if (S.length || moi) { SpreadsheetApp.flush(); P.setProperty('SEQ', String(seq)); }
    const thay = V.filter(h => (tu > seq || Number(h[4]) > tu) && vua[h[0]] !== h[4]).map(h => [h[1], h[2], Number(h[3]), String(h[5]) + h[6] + h[7]]);
    if (coNgay) { const c = CacheService.getScriptCache(); if (!c.get('bang')) { c.put('bang', '1', 60); try { veBangHoc_(V); } catch (x) { console.warn(x); } } }
    return { ok: 1, seq, ai, thay, bo, lamLai: tu > seq ? 1 : 0, gio: Date.now() };
  } finally { if (gui.length) khoa.releaseLock(); }
}

/* ===== Bảng học theo ngày, để xem ===== */
function veBangHoc_(V) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TAB_NGAY) || ss.insertSheet(TAB_NGAY), N = {};
  V.filter(h => h[1] === 'days').forEach(h => {
    let o; try { o = JSON.parse(String(h[5]) + h[6] + h[7]); } catch (x) { return; }
    const d = String(h[2]).split('@')[0], a = N[d] = N[d] || { min: 0, q: 0, ok: 0, sp: 0, nv: 0 };
    Object.keys(a).forEach(k => { a[k] += Number(o[k]) || 0; });
  });
  const D = Object.keys(N).sort().reverse().map(d => { const a = N[d]; return [d.split('-').reverse().join('/'), Math.round(a.min), a.q, a.ok, a.q ? Math.round(a.ok / a.q * 100) + '%' : '', a.sp, a.nv]; });
  sh.clearContents();
  const B = [['Ngày', 'Phút học', 'Số câu làm', 'Câu đúng', 'Tỷ lệ đúng', 'Lượt nói', 'Từ mới']].concat(D);
  sh.getRange(1, 1, B.length, 7).setNumberFormat('@').setValues(B.map(h => h.map(String)));
  sh.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#0b1738').setFontColor('#efda9f');
  sh.setFrozenRows(1);
}

/* ===== Gemini, chỉ chạy khi chị đã dán khóa và bấm nút có chữ Gemini ===== */
function hoiAI_(r, P) {
  const tin = (Array.isArray(r.tin) ? r.tin : []).slice(-40).map(m => ({
    role: m.vai === 'model' ? 'model' : 'user',
    parts: [{ text: String(m.chu || '') }].concat((m.anh || []).slice(0, 3).map(a => ({ inline_data: { mime_type: a.mime, data: a.b64 } })))
  }));
  if (!tin.length) throw loi_('sai_dinh_dang');
  const cau = { temperature: r.nhanh ? .8 : .4, maxOutputTokens: 8192 };
  if (r.json) cau.responseMimeType = 'application/json';
  return goiGemini_({ contents: tin, generationConfig: cau }, r.nhanh ? MO_HINH.nhanh : MO_HINH.ky, P);
}
function chepLoi_(r, P) {
  const ngu = r.ngu === 'vi' ? 'Vietnamese' : 'English';
  return goiGemini_({ contents: [{ role: 'user', parts: [
    { text: 'Transcribe this short recording of a Vietnamese learner speaking ' + ngu + '. Write exactly the words you hear, keep grammar mistakes, do not correct or add anything. Reply with the words only. If there is no speech, reply with an empty line.' },
    { inline_data: { mime_type: String(r.mime || 'audio/webm').split(';')[0], data: String(r.am || '') } }] }], generationConfig: { temperature: 0, maxOutputTokens: 1024 } }, MO_HINH.nhanh, P);
}
function goiGemini_(than, dsMoHinh, P) {
  const khoa = P.getProperty('GEMINI_API_KEY');
  if (!khoa) throw loi_('chua_co_khoa', 'Chưa có khóa Gemini');
  let cuoi = '';
  for (const m of dsMoHinh) {
    const kq = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': khoa }, payload: JSON.stringify(than), muteHttpExceptions: true });
    const so = kq.getResponseCode();
    if (so === 200) {
      const o = JSON.parse(kq.getContentText()), c = (o.candidates || [])[0], chu = c && c.content && (c.content.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      if (chu) return { ok: 1, chu, moHinh: m };
      cuoi = 'trong'; continue;
    }
    cuoi = String(so);
    const tl = kq.getContentText();
    if (so === 401 && /ACCESS_TOKEN_TYPE_UNSUPPORTED/.test(tl)) throw loi_('khoa_moi', 'Google từ chối loại khóa mới');
    if (so === 401 || so === 403 || so === 400 && /API.?key/i.test(tl)) throw loi_('khoa_sai', tl.replace(/\s+/g, ' ').slice(0, 200));
  }
  throw loi_(cuoi === '429' ? 'het_luot' : 'ai_ban', 'Gemini trả về ' + cuoi);
}
