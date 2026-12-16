/* 关系维修站 · 方向卡片图标库（与 App 端方向卡片同一套图形） */
window.RP_WEB_ICONS = [
  { id: 'heart', name: '爱心', d: '<path d="M12 20.5C7.2 17 4 13.9 4 10.3 4 7.5 6.1 5.5 8.7 5.5 10 5.5 11.2 6.1 12 7.1 12.8 6.1 14 5.5 15.3 5.5 17.9 5.5 20 7.5 20 10.3 20 13.9 16.8 17 12 20.5Z"/>' },
  { id: 'heartbreak', name: '心碎', d: '<path d="M12 20.5C7.2 17 4 13.9 4 10.3 4 7.5 6.1 5.5 8.7 5.5 10 5.5 11.2 6.1 12 7.1 12.8 6.1 14 5.5 15.3 5.5 17.9 5.5 20 7.5 20 10.3 20 13.9 16.8 17 12 20.5Z"/><path d="M12 7.3l-2.3 4.1 3 1.4-2.2 4.2"/>' },
  { id: 'kids', name: '孩子', d: '<circle cx="8" cy="7" r="2.8"/><circle cx="16.2" cy="12" r="2.1"/><path d="M3.3 18.5c.5-3.1 2.3-4.8 4.7-4.8s4.2 1.7 4.7 4.8"/><path d="M13.5 19c.3-1.9 1.4-2.9 2.8-2.9 1.3 0 2.4 1 2.7 2.9"/><path d="M10.8 13.4l3.5-.7"/>' },
  { id: 'cloud', name: '云朵', d: '<path d="M7 18.2h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11.2 3.6 3.6 0 0 0 7 18.2z"/>' },
  { id: 'home', name: '小屋', d: '<path d="M4 11.2L12 4l8 7.2"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>' },
  { id: 'people', name: '人际', d: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="9.2" r="2.3"/><path d="M16.4 14.5c2 .2 3.6 1.5 4.1 3.8"/>' },
  { id: 'sprout', name: '嫩芽', d: '<path d="M12 20v-8"/><path d="M12 12c0-3.4-2.6-5.4-6-5 0 3.6 2.4 5.6 6 5z"/><path d="M12 11c0-3 2.2-5 5.5-4.8 0 3.2-2.2 5.2-5.5 4.8z"/>' },
  { id: 'leaf', name: '叶子', d: '<path d="M5 19C4 12 8 6 19 5c1 9-4 14-11 13"/><path d="M5 19c3-4 7-6 11-8"/>' },
  { id: 'clock', name: '时钟', d: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>' },
  { id: 'chat', name: '对话', d: '<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16H10l-4 3v-3H7a2.5 2.5 0 0 1-2.5-2.5z"/>' },
  { id: 'bookmark', name: '书签', d: '<path d="M7 4h10v16l-5-3.6L7 20z"/>' },
  { id: 'sparkle', name: '星光', d: '<path d="M10.6 3.6l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" fill="currentColor" stroke="none"/><path d="M18.4 14.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" stroke="none"/>' }
];
window.rpIconName = function (id) {
  var list = window.RP_WEB_ICONS;
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i].name; } }
  return list[0].name;
};
window.rpIconSvg = function (id, size) {
  var list = window.RP_WEB_ICONS, d = list[0].d;
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) { d = list[i].d; break; } }
  var s = size || 18;
  return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
};
