/* 股市新手村 · 内联 SVG 插画与图标（无外部资源、离线可用）
 * 图标：64×64 线性图标，颜色用 currentColor；场景：480×260 / 640×360 扁平插画。
 */
(function (root) {
  'use strict';

  var P = {
    paper: '#FBF6EC',
    ink: '#2F2A22',
    inkSoft: '#7A7062',
    line: '#E7DBC5',
    cream: '#FFF9EE',
    orange: '#E07A3F',
    orangeSoft: '#F6D9C2',
    gold: '#E6B24A',
    goldSoft: '#F7E6BF',
    blue: '#4E7CA6',
    blueSoft: '#D8E4EF',
    green: '#5E8B6E',
    greenSoft: '#DCE8DD',
    teal: '#4F8A86',
    skin: '#F3C9A4',
    hair: '#3A2E26',
    red: '#C9553D',
    marketGreen: '#4E8C6A'
  };

  /* ---------------- 图标 ---------------- */

  function path(d, extra) {
    return '<path d="' + d + '"' + (extra ? ' ' + extra : '') + '/>';
  }

  var ICONS = {
    coin: '<circle cx="32" cy="32" r="20"/><path d="M24 24l8 9 8-9M32 33v13M24 37h16M24 42h16"/>',
    trend: '<path d="M10 46l14-14 10 8 18-22"/><path d="M44 18h9v9"/>',
    shield: '<path d="M32 8l18 6v16c0 12-8 19-18 24-10-5-18-12-18-24V14z"/><path d="M23 32l7 7 12-13"/>',
    sprout: '<path d="M32 56V30"/><path d="M32 34c0-10-8-16-18-16 0 10 7 16 18 16z"/><path d="M32 28c0-9 7-14 16-14 0 9-6 14-16 14z"/><path d="M16 56h32"/>',
    map: '<path d="M8 16l14-6 20 6 14-6v38l-14 6-20-6-14 6z"/><path d="M22 10v38M42 16v38"/>',
    chart: '<path d="M10 54h44"/><path d="M14 50V38M26 50V28M38 50V20M50 50V30"/><path d="M12 30l12-10 12 4 12-10"/>',
    candle: '<path d="M22 10v12M22 42v12"/><rect x="15" y="22" width="14" height="20" rx="3"/><path d="M42 8v14M42 42v12"/><rect x="35" y="22" width="14" height="20" rx="3"/>',
    clock: '<circle cx="32" cy="32" r="22"/><path d="M32 18v15l10 6"/>',
    door: '<path d="M18 54V16l24-8v46"/><path d="M42 54V8M18 54h30"/><circle cx="36" cy="32" r="2" fill="currentColor" stroke="none"/>',
    receipt: '<path d="M18 10h28v46l-5-4-5 4-5-4-5 4-5-4-5 4z"/><path d="M24 22h16M24 30h16M24 38h10"/>',
    palette: '<path d="M32 9c14 0 24 9 24 21 0 8-6 13-13 13h-6c-3 0-5 2-5 5 0 2 1 4 1 5 0 2-2 2-3 2-12-1-22-11-22-24C8 17 19 9 32 9z"/><circle cx="22" cy="26" r="2.6" fill="currentColor" stroke="none"/><circle cx="32" cy="19" r="2.6" fill="currentColor" stroke="none"/><circle cx="42" cy="26" r="2.6" fill="currentColor" stroke="none"/><circle cx="44" cy="37" r="2.6" fill="currentColor" stroke="none"/>',
    stack: '<ellipse cx="32" cy="15" rx="18" ry="7"/><path d="M14 15v10c0 4 8 7 18 7s18-3 18-7V15"/><path d="M14 26v10c0 4 8 7 18 7s18-3 18-7V26"/><path d="M14 37v10c0 4 8 7 18 7s18-3 18-7V37"/>',
    flame: '<path d="M32 7c3 10 15 14 15 27 0 11-7 21-15 23-8-2-15-10-15-21 0-7 4-11 7-17 3 4 4 7 4 10 2-6 3-13 4-22z"/><path d="M32 42c4-4 4-9 0-13-4 4-4 9 0 13z"/>',
    basket: '<path d="M10 26h44l-5 24H15z"/><path d="M22 26c0-10 5-16 10-16s10 6 10 16"/><path d="M22 36v8M32 36v8M42 36v8"/>',
    gift: '<rect x="12" y="24" width="40" height="14" rx="2"/><rect x="16" y="38" width="32" height="18" rx="2"/><path d="M32 24v32"/><path d="M32 24c-6 0-14-2-14-8 0-8 12-6 14 8zM32 24c6 0 14-2 14-8 0-8-12-6-14 8z"/>',
    alert: '<path d="M32 10l24 42H8z"/><path d="M32 26v12"/><circle cx="32" cy="45" r="1.8" fill="currentColor" stroke="none"/>',
    anchor: '<circle cx="32" cy="14" r="6"/><path d="M32 20v34"/><path d="M22 30h20"/><path d="M12 38c2 11 9 16 20 16s18-5 20-16"/>',
    repair: '<g transform="rotate(-45 32 32)"><rect x="8" y="22" width="48" height="20" rx="10"/><rect x="26" y="26" width="12" height="12" rx="2"/><path d="M16 32h4M18 28v8M42 32h4M44 28v8"/></g>',
    spark: '<path d="M32 8l5 14 14 5-14 5-5 14-5-14-14-5 14-5z"/><path d="M52 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
    lock: '<rect x="14" y="28" width="36" height="26" rx="5"/><path d="M22 28v-8a10 10 0 0120 0v8"/><circle cx="32" cy="39" r="2.5" fill="currentColor" stroke="none"/><path d="M32 41v6"/>',
    check: '<circle cx="32" cy="32" r="22"/><path d="M21 33l8 8 15-17"/>',
    cross: '<circle cx="32" cy="32" r="22"/><path d="M23 23l18 18M41 23L23 41"/>',
    info: '<circle cx="32" cy="32" r="22"/><path d="M32 29v15"/><circle cx="32" cy="20" r="1.8" fill="currentColor" stroke="none"/>',
    book: '<path d="M10 14c7-3 15-3 22 2v38c-7-5-15-5-22-2z"/><path d="M54 14c-7-3-15-3-22 2v38c7-5 15-5 22-2z"/>',
    trophy: '<path d="M22 10h20v14c0 8-4 13-10 15-6-2-10-7-10-15z"/><path d="M22 14h-8c0 8 3 12 9 13M42 14h8c0 8-3 12-9 13"/><path d="M32 39v9M22 54h20M26 48h12"/>',
    calendar: '<rect x="10" y="14" width="44" height="40" rx="5"/><path d="M10 26h44M22 8v10M42 8v10"/><path d="M22 38h4M31 38h4M40 38h4M22 46h4M31 46h4"/>',
    home: '<path d="M10 30l22-18 22 18"/><path d="M16 27v25h12V37h8v15h12V27"/>',
    soundOn: '<path d="M12 24h10l12-10v36L22 40H12z"/><path d="M42 24c4 4 4 12 0 16M48 18c7 8 7 20 0 28"/>',
    soundOff: '<path d="M12 24h10l12-10v36L22 40H12z"/><path d="M42 24l12 16M54 24L42 40"/>',
    theater: '<rect x="8" y="14" width="48" height="34" rx="5"/><path d="M20 54h24M32 48v6"/><path d="M24 26l8 6-8 6z" fill="currentColor" stroke="none"/>',
    play: '<path d="M22 12l28 20-28 20z"/>',
    replay: '<path d="M52 32a20 20 0 1 1-6-14"/><path d="M52 14v10H42"/>',
    back: '<path d="M40 14L22 32l18 18"/>',
    forward: '<path d="M24 14l18 18-18 18"/>',
    moon: '<path d="M40 10a22 22 0 100 44 18 18 0 010-44z"/>',
    star: '<path d="M32 10l6 14 15 2-11 10 3 15-13-7-13 7 3-15-11-10 15-2z"/>'
  };

  function icon(name, cls) {
    var inner = ICONS[name] || ICONS.info;
    var klass = 'ic' + (cls ? ' ' + cls : '');
    return (
      '<svg class="' + klass + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false" ' +
      'fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">' +
      inner + '</svg>'
    );
  }

  /* ---------------- 人物 ---------------- */

  function person(x, y, opts) {
    opts = opts || {};
    var shirt = opts.shirt || P.orange;
    var hair = opts.hair || P.hair;
    var skin = opts.skin || P.skin;
    var scale = opts.scale || 1;
    var bag = opts.bag
      ? '<path d="M-14 -52 L14 -34" stroke="' + P.ink + '" stroke-width="4" fill="none"/>' +
        '<rect x="10" y="-36" width="20" height="22" rx="6" fill="' + P.gold + '" stroke="' + P.ink + '" stroke-width="2.5"/>'
      : '';
    var apron = opts.apron
      ? '<path d="M-11 -54 h22 v30 q-11 4 -22 0 z" fill="' + opts.apron + '" opacity=".92"/>' +
        '<path d="M-11 -54 L-17 -64 M11 -54 L17 -64" stroke="' + opts.apron + '" stroke-width="4" stroke-linecap="round"/>'
      : '';
    var cup = opts.cup
      ? '<g transform="translate(26 -46)"><path d="M-7 -8h14l-2 18h-10z" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="2"/><path d="M0 -8v-8" stroke="' + P.ink + '" stroke-width="2"/></g>'
      : '';
    var cap = opts.cap
      ? '<path d="M-17 -84 q17 -14 34 0 l4 6 q-21 6 -42 0 z" fill="' + (opts.capColor || P.blue) + '" stroke="' + P.ink + '" stroke-width="2"/>'
      : '';
    return (
      '<g class="ill-person' + (opts.who ? ' who-' + opts.who : '') + '" transform="translate(' + x + ' ' + y + ')' + (scale !== 1 ? ' scale(' + scale + ')' : '') + '">' +
      '<ellipse cx="0" cy="4" rx="30" ry="7" fill="rgba(47,42,34,.10)"/>' +
      '<g class="ill-person-bob">' +
      '<rect x="-14" y="-22" width="11" height="26" rx="5" fill="' + P.inkSoft + '"/>' +
      '<rect x="3" y="-22" width="11" height="26" rx="5" fill="' + P.inkSoft + '"/>' +
      '<path d="M-20 -56 q20 -12 40 0 l5 38 q-25 8 -50 0 z" fill="' + shirt + '"/>' +
      '<path d="M-20 -52 q-12 12 -8 26" stroke="' + shirt + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M20 -52 q12 12 8 26" stroke="' + shirt + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<circle cx="-27" cy="-25" r="5" fill="' + skin + '"/>' +
      '<circle cx="27" cy="-25" r="5" fill="' + skin + '"/>' +
      apron + bag +
      '<circle cx="0" cy="-76" r="16" fill="' + skin + '"/>' +
      '<path d="M-16 -80 q2 -18 17 -18 q16 0 16 19 q-9 -7 -17 -7 q-9 0 -16 6 z" fill="' + hair + '"/>' +
      cap +
      '<circle cx="-5" cy="-75" r="1.8" fill="' + P.ink + '"/>' +
      '<circle cx="6" cy="-75" r="1.8" fill="' + P.ink + '"/>' +
      '<path d="M-4 -69 q5 4 10 0" stroke="' + P.ink + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      cup +
      '</g>' +
      '</g>'
    );
  }

  function cloud(x, y, s, opacity) {
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#FFFFFF" opacity="' + opacity + '"><g class="ill-cloud">' +
      '<ellipse cx="0" cy="0" rx="30" ry="14"/><ellipse cx="24" cy="-4" rx="20" ry="12"/><ellipse cx="-22" cy="4" rx="18" ry="10"/>' +
      '</g></g>'
    );
  }

  function tree(x, y, s) {
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<rect x="-5" y="-30" width="10" height="34" rx="4" fill="#9A7A55"/>' +
      '<circle cx="0" cy="-46" r="24" fill="#7FA283"/>' +
      '<circle cx="-16" cy="-34" r="16" fill="#8FB292"/>' +
      '<circle cx="16" cy="-36" r="15" fill="#6F9575"/>' +
      '</g>'
    );
  }

  function sparkle(x, y, s, color) {
    return (
      '<g class="ill-sparkle" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + (color || P.gold) + '">' +
      '<path d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6 Z"/>' +
      '</g>'
    );
  }

  function candle(x, open, close, high, low, up) {
    var color = up ? P.red : P.marketGreen;
    var top = Math.min(open, close);
    var bodyH = Math.max(3, Math.abs(close - open));
    return (
      '<g class="ill-candle"><path d="M' + x + ' ' + high + 'V' + low + '" stroke="' + color + '" stroke-width="2.2"/>' +
      '<rect x="' + (x - 7) + '" y="' + top + '" width="14" height="' + bodyH + '" rx="2" fill="' + color + '"/></g>'
    );
  }

  /* ---------------- 场景 ---------------- */

  var SCENES = {
    /* 首页主插画：小周走向村庄 */
    home:
      '<svg class="scene-svg" viewBox="0 0 480 260" role="img" aria-label="小周背着包走向股市新手村">' +
      '<defs><linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#FBEDD6"/><stop offset="1" stop-color="#F5DBB9"/></linearGradient></defs>' +
      '<rect width="480" height="260" rx="26" fill="url(#vSky)"/>' +
      '<g class="ill-sun"><circle cx="398" cy="54" r="32" fill="#F4C87D"/>' +
      '<circle cx="398" cy="54" r="46" fill="#F4C87D" opacity=".25"/></g>' +
      cloud(90, 48, 1, 0.75) + cloud(300, 78, 0.7, 0.55) +
      '<path d="M0 198 q90 -36 190 -14 q110 26 290 -8 v84 H0z" fill="#E7CFA8"/>' +
      '<path d="M0 222 q120 -22 240 -4 q120 18 240 -10 v52 H0z" fill="#D9BE95"/>' +
      /* 远处的小屋 */
      '<g transform="translate(408 172)">' +
      '<path d="M-38 -8 L0 -44 L38 -8 Z" fill="' + P.orange + '"/>' +
      '<rect x="-28" y="-8" width="56" height="44" rx="4" fill="#FFF4E2" stroke="' + P.ink + '" stroke-width="2.5"/>' +
      '<rect x="-8" y="10" width="16" height="26" rx="3" fill="#C98A54"/>' +
      '<circle cx="18" cy="6" r="6" fill="#F4C87D" stroke="' + P.ink + '" stroke-width="2"/>' +
      '<rect x="10" y="-32" width="14" height="20" rx="3" fill="#C98A54"/>' +
      '</g>' +
      tree(330, 214, 1) + tree(26, 222, 0.9) +
      /* 村牌 */
      '<g transform="translate(270 148)">' +
      '<rect x="-6" y="-8" width="9" height="76" rx="4" fill="#8A6A4A"/>' +
      '<rect x="-58" y="-40" width="116" height="44" rx="12" fill="#FFF9EE" stroke="' + P.ink + '" stroke-width="3"/>' +
      '<text x="0" y="-11" text-anchor="middle" font-size="18" font-weight="700" fill="' + P.ink + '" font-family="sans-serif">股市新手村</text>' +
      '</g>' +
      /* 小路虚线 */
      '<path d="M24 248 q100 -26 190 -16 q74 8 108 -28" stroke="#C7A679" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="2 19"/>' +
      /* 飘起的金币 */
      '<g class="ill-float" fill="' + P.gold + '" stroke="' + P.ink + '" stroke-width="2.2">' +
      '<circle cx="222" cy="96" r="11"/><circle cx="246" cy="72" r="8"/><circle cx="200" cy="64" r="7"/>' +
      '</g>' +
      '<g class="ill-float" stroke="' + P.ink + '" stroke-width="2" fill="none" stroke-linecap="round">' +
      '<path d="M216 96 h12 M222 90 v12"/><path d="M242 72 h8"/><path d="M196 64 h8"/>' +
      '</g>' +
      sparkle(258, 100, 0.8) + sparkle(186, 84, 0.6, '#FFFFFF') +
      person(150, 236, { shirt: P.orange, bag: true, scale: 0.98, who: 'zhou' }) +
      '</svg>',

    /* 出租屋 */
    room:
      '<svg class="scene-svg" viewBox="0 0 480 260" role="img" aria-label="周五晚上的出租屋，小周收到两条消息">' +
      '<rect width="480" height="260" rx="26" fill="#F4E8D4"/>' +
      '<rect y="196" width="480" height="64" fill="#E3D0B4"/>' +
      '<rect x="30" y="34" width="66" height="48" rx="6" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="4"/>' +
      '<path d="M38 70 l14 -16 10 10 12 -16 12 22" stroke="#9CB4A0" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="78" cy="48" r="5" fill="' + P.gold + '"/>' +
      /* 窗户 */
      '<g>' +
      '<rect x="286" y="26" width="134" height="110" rx="10" fill="#2E3A50" stroke="#FFF6E6" stroke-width="8"/>' +
      '<circle cx="388" cy="56" r="14" fill="#F7E4B8"/>' +
      '<circle cx="322" cy="48" r="2" fill="#FFF6E6"/><circle cx="342" cy="70" r="1.6" fill="#FFF6E6"/><circle cx="372" cy="96" r="1.8" fill="#FFF6E6"/><circle cx="310" cy="102" r="1.4" fill="#FFF6E6"/>' +
      '<path d="M353 26 v110 M286 80 h134" stroke="#FFF6E6" stroke-width="5"/>' +
      '<path d="M276 20 q-10 20 0 42 M430 20 q10 20 0 42" stroke="' + P.orangeSoft + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '</g>' +
      /* 床 */
      '<g>' +
      '<rect x="20" y="166" width="176" height="52" rx="14" fill="#D7BF9F"/>' +
      '<rect x="30" y="154" width="70" height="26" rx="10" fill="#FFF6E6"/>' +
      '<rect x="92" y="170" width="96" height="32" rx="10" fill="' + P.orangeSoft + '"/>' +
      '</g>' +
      /* 书桌与台灯 */
      '<g>' +
      '<rect x="306" y="170" width="150" height="12" rx="5" fill="#C79A66"/>' +
      '<rect x="316" y="182" width="10" height="42" fill="#B08555"/><rect x="436" y="182" width="10" height="42" fill="#B08555"/>' +
      '<rect x="352" y="132" width="50" height="26" rx="4" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="2"/>' +
      '<path d="M362 140 h24 M362 146 h16" stroke="' + P.inkSoft + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M398 158 v12" stroke="' + P.ink + '" stroke-width="3"/><path d="M390 170 h16" stroke="' + P.ink + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M398 120 l-16 30 h32 z" fill="' + P.gold + '" stroke="' + P.ink + '" stroke-width="2"/>' +
      '<circle cx="398" cy="150" r="30" fill="#F7E2AE" opacity=".35"/>' +
      '</g>' +
      /* 小周拿着手机 */
      person(124, 226, { shirt: P.orange, scale: 0.92, who: 'zhou' }) +
      '<g transform="translate(158 178) rotate(-12)"><rect x="-9" y="-14" width="18" height="28" rx="4" fill="' + P.ink + '"/><rect x="-6" y="-10" width="12" height="20" rx="2" fill="#DCE8F4"/></g>' +
      /* 对话气泡 */
      '<g><rect x="190" y="58" width="88" height="34" rx="12" fill="#FFF9EE" stroke="' + P.ink + '" stroke-width="2.5"/><path d="M206 92 l-4 12 14 -12z" fill="#FFF9EE" stroke="' + P.ink + '" stroke-width="2.5"/><text x="234" y="80" text-anchor="middle" font-size="13" fill="' + P.ink + '" font-family="sans-serif">稳翻倍！</text></g>' +
      sparkle(452, 60, 0.7) +
      '</svg>',

    /* 奶茶店 */
    shop:
      '<svg class="scene-svg" viewBox="0 0 480 260" role="img" aria-label="王姐的奶茶店，柜台后挂着账本">' +
      '<rect width="480" height="260" rx="26" fill="#F7E8D2"/>' +
      '<rect y="200" width="480" height="60" fill="#E8D2B2"/>' +
      '<defs><pattern id="vAwning" width="40" height="40" patternUnits="userSpaceOnUse">' +
      '<rect width="20" height="40" fill="' + P.orange + '"/><rect x="20" width="20" height="40" fill="' + P.cream + '"/></pattern></defs>' +
      '<rect x="36" y="22" width="408" height="34" rx="10" fill="url(#vAwning)"/>' +
      '<rect x="36" y="22" width="408" height="34" rx="10" fill="none" stroke="' + P.ink + '" stroke-width="2.5"/>' +
      /* 招牌 */
      '<g><rect x="150" y="66" width="180" height="42" rx="12" fill="#FFF9EE" stroke="' + P.ink + '" stroke-width="3"/>' +
      '<text x="240" y="94" text-anchor="middle" font-size="19" font-weight="700" fill="' + P.ink + '" font-family="sans-serif">王姐奶茶</text></g>' +
      /* 吊灯 */
      '<g stroke="' + P.inkSoft + '" stroke-width="2"><path d="M70 56v22M420 56v22"/></g>' +
      '<circle cx="70" cy="84" r="9" fill="' + P.gold + '"/><circle cx="420" cy="84" r="9" fill="' + P.gold + '"/>' +
      /* 柜台 */
      '<rect x="248" y="168" width="200" height="66" rx="10" fill="#F8E6C8" stroke="' + P.ink + '" stroke-width="2.5"/>' +
      '<rect x="248" y="160" width="200" height="12" rx="5" fill="#C99C68" stroke="' + P.ink + '" stroke-width="2"/>' +
      /* 菜单板 */
      '<g><rect x="276" y="102" width="130" height="52" rx="6" fill="#2E3A36" stroke="' + P.ink + '" stroke-width="2"/>' +
      '<path d="M288 118 h106 M288 128 h84 M288 138 h96" stroke="#EADFC8" stroke-width="3" stroke-linecap="round" opacity=".85"/></g>' +
      /* 杯子 */
      '<g><rect x="212" y="176" width="22" height="30" rx="4" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="2"/><path d="M216 184h14" stroke="' + P.orange + '" stroke-width="3"/><rect x="238" y="182" width="22" height="24" rx="4" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="2"/><path d="M242 190h14" stroke="' + P.orange + '" stroke-width="3"/></g>' +
      /* 王姐在柜台后 */
      person(372, 232, { shirt: P.cream, hair: '#4A3628', apron: P.teal, scale: 0.92, who: 'wang' }) +
      /* 小周 */
      person(128, 232, { shirt: P.orange, scale: 0.94, who: 'zhou' }) +
      /* 账本 */
      '<g transform="translate(80 200) rotate(-6)"><rect x="-24" y="-34" width="48" height="38" rx="5" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="2.5"/><path d="M-14 -22 h28 M-14 -13 h28 M-14 -4 h18" stroke="' + P.inkSoft + '" stroke-width="3" stroke-linecap="round"/></g>' +
      sparkle(24, 140, 0.7) + sparkle(458, 132, 0.8) +
      '</svg>',

    /* 券商营业部 */
    exchange:
      '<svg class="scene-svg" viewBox="0 0 480 260" role="img" aria-label="券商营业部大厅，行情屏上的数字在跳动">' +
      '<rect width="480" height="260" rx="26" fill="#EAF0F0"/>' +
      '<rect y="204" width="480" height="56" fill="#D9E2E1"/>' +
      /* 行情大屏 */
      '<g class="ill-screen"><rect x="150" y="22" width="294" height="126" rx="12" fill="#22303B" stroke="' + P.ink + '" stroke-width="3"/>' +
      '<rect x="160" y="32" width="80" height="16" rx="4" fill="#31444F"/>' +
      '<text x="170" y="45" font-size="10" fill="#EADFC8" font-family="sans-serif">行情</text>' +
      '<path d="M160 58 h274" stroke="#3D525E" stroke-width="1.5"/>' +
      '<path d="M184 70 v46 M184 84 h56" stroke="' + P.marketGreen + '" stroke-width="4"/>' +
      '<rect x="180" y="82" width="8" height="20" fill="' + P.marketGreen + '"/>' +
      '<path d="M232 66 v56 M232 76 h52" stroke="' + P.red + '" stroke-width="4"/>' +
      '<rect x="228" y="78" width="8" height="26" fill="' + P.red + '"/>' +
      '<path d="M280 72 v44 M280 82 h54" stroke="' + P.red + '" stroke-width="4"/>' +
      '<rect x="276" y="86" width="8" height="18" fill="' + P.red + '"/>' +
      '<path d="M330 68 v52 M330 80 h56" stroke="' + P.marketGreen + '" stroke-width="4"/>' +
      '<rect x="326" y="82" width="8" height="24" fill="' + P.marketGreen + '"/>' +
      '<path d="M388 74 v40 M388 84 h40" stroke="' + P.red + '" stroke-width="4"/>' +
      '<rect x="384" y="88" width="8" height="16" fill="' + P.red + '"/>' +
      '<path d="M162 126 h270 M162 136 h270" stroke="#3D525E" stroke-width="2"/>' +
      '<text x="300" y="138" text-anchor="middle" font-size="9" fill="#B7C4CB" font-family="sans-serif">红涨绿跌 · 涨跌幅以数字为准</text>' +
      '</g>' +
      /* 时钟 */
      '<g transform="translate(74 82)"><circle r="34" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="3"/>' +
      '<circle r="27" fill="none" stroke="' + P.line + '" stroke-width="2"/>' +
      '<path d="M0 -18 V0 L14 8" stroke="' + P.ink + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle r="3" fill="' + P.ink + '"/></g>' +
      '<text x="74" y="136" text-anchor="middle" font-size="11" fill="' + P.inkSoft + '" font-family="sans-serif">周一 9:30</text>' +
      /* 导览图 */
      '<g transform="translate(26 160)"><rect width="106" height="82" rx="10" fill="' + P.cream + '" stroke="' + P.ink + '" stroke-width="2.5"/>' +
      '<text x="53" y="20" text-anchor="middle" font-size="11" fill="' + P.ink + '" font-family="sans-serif">导览图</text>' +
      '<path d="M16 54 q16 -18 32 -6 q14 10 28 -4 q8 -8 16 4" stroke="' + P.orange + '" stroke-width="3" fill="none" stroke-dasharray="4 5" stroke-linecap="round"/>' +
      '<circle cx="16" cy="54" r="5" fill="' + P.orange + '"/><circle cx="50" cy="50" r="5" fill="' + P.gold + '"/><circle cx="84" cy="48" r="5" fill="' + P.blue + '"/></g>' +
      /* 阿杰（蓝帽）与小周 */
      person(254, 234, { shirt: P.blueSoft, hair: P.hair, cap: true, capColor: P.blue, scale: 0.92, who: 'jie' }) +
      person(372, 234, { shirt: P.orange, bag: true, scale: 0.92, who: 'zhou' }) +
      '</svg>',

    /* 第 2 关：阿杰发来的行情截图 */
    chart:
      '<svg class="scene-svg" viewBox="0 0 480 260" role="img" aria-label="阿杰发来的行情截图：K 线、均线与成交量">' +
      '<rect width="480" height="260" rx="26" fill="#ECF0EE"/>' +
      '<rect y="208" width="480" height="52" fill="#DBE2DC"/>' +
      '<g class="ill-screen">' +
      '<rect x="40" y="10" width="400" height="184" rx="12" fill="#1F2B36" stroke="' + P.ink + '" stroke-width="3"/>' +
      '<text x="56" y="33" font-size="11" fill="#EADFC8" font-family="sans-serif">阿杰发来的截图 · 日 K</text>' +
      '<text x="424" y="33" text-anchor="end" font-size="9" fill="#8FA0AB" font-family="sans-serif">红涨绿跌 · 示例数据</text>' +
      '<path d="M56 44h368" stroke="#3D525E" stroke-width="1.5"/>' +
      '<path d="M56 146h368" stroke="#3D525E" stroke-width="1.5"/>' +
      candle(92, 132, 118, 110, 138, true) +
      candle(136, 118, 124, 112, 130, false) +
      candle(180, 124, 106, 98, 128, true) +
      candle(224, 106, 112, 100, 120, false) +
      candle(268, 112, 92, 80, 116, true) +
      candle(312, 92, 100, 86, 106, false) +
      candle(356, 100, 74, 62, 104, true) +
      candle(400, 74, 82, 68, 88, false) +
      '<path d="M84 126 L128 121 L172 113 L216 109 L260 103 L304 97 L348 88 L392 82" stroke="#EBC57C" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M84 122 L128 120 L172 117 L216 115 L260 112 L304 108 L348 104 L392 100" stroke="#8FB6D9" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="85" y="176" width="14" height="10" rx="2" fill="' + P.red + '" opacity=".85"/>' +
      '<rect x="129" y="170" width="14" height="16" rx="2" fill="' + P.marketGreen + '" opacity=".85"/>' +
      '<rect x="173" y="172" width="14" height="14" rx="2" fill="' + P.red + '" opacity=".85"/>' +
      '<rect x="217" y="174" width="14" height="12" rx="2" fill="' + P.marketGreen + '" opacity=".85"/>' +
      '<rect x="261" y="166" width="14" height="20" rx="2" fill="' + P.red + '" opacity=".85"/>' +
      '<rect x="305" y="168" width="14" height="18" rx="2" fill="' + P.marketGreen + '" opacity=".85"/>' +
      '<rect x="349" y="152" width="14" height="34" rx="2" fill="' + P.red + '" opacity=".85"/>' +
      '<rect x="393" y="160" width="14" height="26" rx="2" fill="' + P.marketGreen + '" opacity=".85"/>' +
      '<text x="56" y="164" font-size="9" fill="#8FA0AB" font-family="sans-serif">成交量</text>' +
      '</g>' +
      person(86, 254, { shirt: P.blueSoft, hair: P.hair, cap: true, capColor: P.blue, scale: 0.88, who: 'jie' }) +
      person(412, 254, { shirt: P.orange, bag: true, scale: 0.88, who: 'zhou' }) +
      '</svg>',

    /* 第 2 关探索地图背景：行情图找茬 */
    chartMap:
      '<svg class="scene-svg map-svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label="行情图找茬地图：K 线、均线、成交量、分时图与盘口五档">' +
      '<rect width="640" height="360" rx="24" fill="#F8F0E0"/>' +
      '<path d="M0 322 q160 -30 320 -8 q160 20 320 -12 v58 H0z" fill="#EADCC2"/>' +
      cloud(560, 26, 0.65, 0.55) + cloud(78, 330, 0.55, 0.45) + sparkle(34, 68, 0.7) + sparkle(622, 306, 0.8) +
      '<g class="ill-screen">' +
      '<rect x="118" y="44" width="388" height="212" rx="14" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2.5"/>' +
      '<text x="134" y="68" font-size="11" fill="' + P.inkSoft + '" font-family="sans-serif">日 K 线 · 主图</text>' +
      '<path d="M134 76h356" stroke="' + P.line + '" stroke-width="1.5"/>' +
      '<g stroke="' + P.line + '" stroke-width="1" opacity=".7"><path d="M134 110h356M134 150h356M134 190h356M134 232h356"/></g>' +
      '<path d="M134 118h356" stroke="' + P.red + '" stroke-width="1.6" stroke-dasharray="6 6" opacity=".55"/>' +
      '<text x="494" y="113" text-anchor="end" font-size="9" fill="' + P.red + '" font-family="sans-serif">阻力</text>' +
      '<path d="M134 206h356" stroke="' + P.blue + '" stroke-width="1.6" stroke-dasharray="6 6" opacity=".55"/>' +
      '<text x="494" y="201" text-anchor="end" font-size="9" fill="' + P.blue + '" font-family="sans-serif">支撑</text>' +
      candle(162, 188, 170, 160, 194, true) +
      candle(202, 170, 178, 162, 186, false) +
      candle(242, 178, 160, 150, 184, true) +
      candle(282, 160, 168, 154, 176, false) +
      candle(322, 168, 148, 136, 174, true) +
      candle(362, 148, 156, 140, 164, false) +
      candle(402, 156, 124, 112, 160, true) +
      candle(442, 124, 134, 116, 142, false) +
      candle(482, 134, 128, 118, 144, true) +
      '<path d="M150 180 L190 172 L230 164 L270 160 L310 152 L350 148 L390 140 L430 134 L470 130" stroke="' + P.orange + '" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M150 172 L190 170 L230 166 L270 162 L310 158 L350 154 L390 148 L430 144 L470 142" stroke="' + P.blue + '" stroke-width="2" fill="none" stroke-linecap="round" opacity=".75"/>' +
      '</g>' +
      '<rect x="118" y="268" width="388" height="58" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<text x="130" y="283" font-size="9" fill="' + P.inkSoft + '" font-family="sans-serif">成交量</text>' +
      '<g opacity=".8"><rect x="142" y="308" width="14" height="10" rx="2" fill="' + P.red + '"/><rect x="170" y="302" width="14" height="16" rx="2" fill="' + P.marketGreen + '"/><rect x="198" y="306" width="14" height="12" rx="2" fill="' + P.red + '"/><rect x="226" y="300" width="14" height="18" rx="2" fill="' + P.marketGreen + '"/><rect x="254" y="304" width="14" height="14" rx="2" fill="' + P.red + '"/><rect x="282" y="296" width="14" height="22" rx="2" fill="' + P.marketGreen + '"/><rect x="310" y="286" width="14" height="32" rx="2" fill="' + P.red + '"/><rect x="338" y="294" width="14" height="24" rx="2" fill="' + P.marketGreen + '"/><rect x="366" y="302" width="14" height="16" rx="2" fill="' + P.red + '"/><rect x="394" y="298" width="14" height="20" rx="2" fill="' + P.marketGreen + '"/><rect x="422" y="308" width="14" height="10" rx="2" fill="' + P.red + '"/><rect x="450" y="304" width="14" height="14" rx="2" fill="' + P.marketGreen + '"/></g>' +
      '<rect x="516" y="44" width="106" height="96" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<text x="528" y="62" font-size="10" fill="' + P.inkSoft + '" font-family="sans-serif">分时图</text>' +
      '<path d="M528 122 L540 106 L552 112 L564 92 L576 100 L588 84 L600 96 L612 78" stroke="' + P.orange + '" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M528 118 L540 114 L552 112 L564 108 L576 106 L588 102 L600 100 L612 94" stroke="' + P.blue + '" stroke-width="2" fill="none" stroke-dasharray="4 4" opacity=".8"/>' +
      '<rect x="18" y="214" width="86" height="114" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<text x="30" y="232" font-size="9" fill="' + P.inkSoft + '" font-family="sans-serif">盘口五档</text>' +
      '<g fill="' + P.orangeSoft + '"><rect x="30" y="240" width="42" height="7" rx="2"/><rect x="30" y="251" width="32" height="7" rx="2"/><rect x="30" y="262" width="48" height="7" rx="2"/></g>' +
      '<g fill="' + P.blueSoft + '"><rect x="30" y="282" width="38" height="7" rx="2"/><rect x="30" y="293" width="52" height="7" rx="2"/><rect x="30" y="304" width="28" height="7" rx="2"/><rect x="30" y="315" width="44" height="7" rx="2"/></g>' +
      '</svg>',

    /* 第 3 关探索地图：三份账本体检单（热点由 DOM 覆盖） */
    ledgerMap:
      '<svg class="scene-svg map-svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label="三份账本体检单底图：三张报表与常用指标">' +
      '<rect width="640" height="360" rx="24" fill="#F8F0E0"/>' +
      '<path d="M0 318 q160 -26 320 -8 q160 20 320 -12 v62 H0z" fill="#EADCC2"/>' +
      cloud(574, 30, 0.6, 0.5) + cloud(72, 326, 0.5, 0.4) + sparkle(24, 66, 0.7) + sparkle(620, 312, 0.8) +
      '<rect x="40" y="38" width="172" height="118" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<circle cx="66" cy="66" r="14" fill="' + P.greenSoft + '"/><path d="M58 66h16M66 58v16" stroke="' + P.green + '" stroke-width="2" stroke-linecap="round"/>' +
      '<g stroke="' + P.ink + '" stroke-width="3" stroke-linecap="round" opacity=".65"><path d="M90 60h98M90 74h64"/></g>' +
      '<g stroke="' + P.line + '" stroke-width="3" stroke-linecap="round"><path d="M60 96h132M60 112h132M60 128h92"/></g>' +
      '<rect x="234" y="38" width="172" height="118" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<g fill="' + P.orange + '" opacity=".85"><rect x="252" y="104" width="12" height="34" rx="3"/><rect x="276" y="84" width="12" height="54" rx="3"/><rect x="300" y="94" width="12" height="44" rx="3"/><rect x="324" y="70" width="12" height="68" rx="3"/><rect x="348" y="88" width="12" height="50" rx="3"/><rect x="372" y="110" width="12" height="28" rx="3"/></g>' +
      '<path d="M250 100 L286 82 L312 90 L340 66 L370 84 L394 100" stroke="' + P.ink + '" stroke-width="2" fill="none" stroke-linecap="round" opacity=".5"/>' +
      '<rect x="428" y="38" width="172" height="118" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<g fill="' + P.blueSoft + '"><circle cx="466" cy="82" r="18"/><circle cx="466" cy="82" r="10" fill="#FFF9EE"/></g>' +
      '<path d="M466 64a18 18 0 0 1 16 10l-8 4a10 10 0 0 0 -8 -6z" fill="' + P.blue + '"/>' +
      '<path d="M448 134h132M496 76h84M496 94h64M496 112h78" stroke="' + P.line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="104" y="176" width="192" height="58" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<circle cx="130" cy="205" r="13" fill="' + P.orangeSoft + '"/><path d="M124 205h12M130 199v12" stroke="' + P.orange + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M154 196h120M154 212h84" stroke="' + P.line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="332" y="176" width="192" height="58" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<rect x="352" y="190" width="28" height="30" rx="5" fill="' + P.goldSoft + '"/><path d="M360 204h12M360 211h8" stroke="' + P.gold + '" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M396 196h108M396 212h72" stroke="' + P.line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="48" y="250" width="224" height="82" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<g stroke="' + P.green + '" stroke-width="2.5" fill="none" opacity=".8"><circle cx="78" cy="288" r="16"/><path d="M70 288l6 7 12 -14"/></g>' +
      '<path d="M108 276h132M108 292h104M108 308h74" stroke="' + P.line + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="316" y="250" width="224" height="82" rx="12" fill="#FFF9EE" stroke="' + P.inkSoft + '" stroke-width="2"/>' +
      '<circle cx="348" cy="290" r="16" fill="' + P.goldSoft + '"/><path d="M348 280v20M342 286h12M342 294h12" stroke="' + P.gold + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M378 276h140M378 292h110M378 308h86" stroke="' + P.line + '" stroke-width="4" stroke-linecap="round"/>' +
      '</svg>',

    /* 探索地图背景（热点由 DOM 覆盖） */
    mapBg:
      '<svg class="scene-svg map-svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label="交易所探索地图底图">' +
      '<rect width="640" height="360" rx="24" fill="#F8F0E0"/>' +
      '<path d="M0 300 q140 -46 300 -16 q170 32 340 -14 v90 H0z" fill="#EADCC2"/>' +
      '<path d="M520 0 q30 90 -10 180 q-30 70 40 180" stroke="#D8E7E4" stroke-width="30" fill="none" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M30 40 q120 70 250 30 q130 -40 260 20" stroke="#DCC8A8" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="3 18"/>' +
      '<g fill="#EADCC4"><rect x="470" y="52" width="92" height="58" rx="8"/><rect x="40" y="140" width="76" height="52" rx="8"/><rect x="530" y="250" width="70" height="46" rx="8"/></g>' +
      '<g stroke="#D9C4A2" stroke-width="2" fill="#EFE2CB"><rect x="478" y="60" width="76" height="42" rx="4"/><rect x="48" y="148" width="60" height="36" rx="4"/><rect x="538" y="258" width="54" height="30" rx="4"/></g>' +
      '<g opacity=".55">' + tree(560, 180, 0.8) + tree(100, 260, 0.9) + tree(350, 320, 0.7) + tree(610, 30, 0.6) + '</g>' +
      cloud(520, 40, 0.7, 0.6) + cloud(120, 40, 0.8, 0.55) +
      '<g transform="translate(48 320)" opacity=".6"><circle r="18" fill="none" stroke="' + P.inkSoft + '" stroke-width="2"/><path d="M0 -12 L5 0 L0 8 L-5 0 Z" fill="' + P.orange + '"/><text x="0" y="-24" text-anchor="middle" font-size="10" fill="' + P.inkSoft + '" font-family="sans-serif">N</text></g>' +
      sparkle(320, 60, 1.1, '#EAD5AF') + sparkle(220, 300, 0.8, '#E3CDA8') +
      '</svg>'
  };

  function scene(name) {
    return SCENES[name] || SCENES.home;
  }

  root.VillageIllustrations = {
    palette: P,
    icons: Object.keys(ICONS),
    icon: icon,
    scene: scene
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
