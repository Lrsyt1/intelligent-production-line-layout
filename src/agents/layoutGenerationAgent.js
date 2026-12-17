import { transferRoute } from './materialRouting.js?v=17';
import { esc, sectionTitle } from './shared.js?v=17';

// Agent 3A: define facility bounds and display the current engineering constraints.
export function renderConstraintsPage(state) {
  return `${sectionTitle('阶段 3 / 7', '约束协调与边界确定', '定义厂房、通道和设备间距，并检查约束之间是否冲突。')}
    <div class="cols"><section class="panel"><h3>厂房与安全边界</h3><div class="inputs-grid">
      <label class="field">长度（m）<input id="length" type="number" value="${state.length}"></label><label class="field">宽度（m）<input id="width" type="number" value="${state.width}"></label>
      <label class="field">最小安全间距（m）<input id="safety" type="number" step=".1" value="${state.safety}"></label><label class="field">通道宽度（m）<input id="aisle" type="number" step=".1" value="${state.aisle}"></label></div>
      <div class="constraint-box"><b>硬约束</b><p>设备边界必须位于厂房范围内；设备不得重叠；主通道宽度不得小于设定值。</p></div></section>
      <section class="panel"><h3>已确认设备与占地</h3><ol>${state.machines.map((id,i) => { const m = state.equipment.find(item => item.id === id); return `<li>${esc(state.steps[i])} · ${esc(m.name)}（${m.w} × ${m.h} m）</li>`; }).join('')}</ol><h3>约束网络</h3><div class="constraint-network"><span>厂房边界</span><i>—</i><span>设备占地</span><i>—</i><span>安全间距</span><i>—</i><span>物流通道</span></div>
      <div class="method-note">理论映射：量词约束满足 / 稳健设计。布局位置误差可设置为 ±0.1 m 进行边界裕度检查。</div></section></div>
      <div class="nav-actions"><button class="soft" id="back">← 上一步</button><button class="primary" id="save-constraints">确认约束并继续 →</button></div>`;
}

// Agent 3B: retrieve scenario knowledge from the request and current process/equipment state.
export function getKnowledge(state) {
  const text = `${state.product} ${state.request} ${state.steps.join(' ')}`.toLowerCase();
  const terms = [...new Set(state.steps.map(step => step.replace(/[\s\d]/g, '')).filter(Boolean))];
  const clean = state.steps.includes('定量灌装');
  const cnc = text.includes('机械') || text.includes('加工');
  return [
    { icon: '⚙', title: '设备知识', desc: state.machines.map(id => state.equipment.find(machine => machine.id === id)?.name).filter(Boolean).join('、') + '；按工序能力匹配', tag: '设备库命中' },
    { icon: '⇢', title: '工艺知识', desc: '当前工艺链：' + state.steps.join(' → '), tag: '工序匹配' },
    { icon: '▦', title: '布局案例', desc: clean ? '连续包装工序优先比较直线型与 U 型；关注灌装、封口和装箱衔接。' : cnc ? '加工工序按先后次序排列，检测工位邻近加工末端，缩短在制品搬运。' : '按 ' + (terms.slice(0, 4).join('、') || '当前工艺') + ' 的先后关系生成布局候选。', tag: '场景规则' },
    { icon: '⌖', title: '设计约束', desc: `厂房 ${state.length}×${state.width} m；设备边界、${state.safety} m 安全间距、${state.aisle} m 通道宽度作为硬约束。`, tag: '实时参数' }
  ];
}

export function renderKnowledgePage(state) {
  const items = getKnowledge(state);
  return `${sectionTitle('阶段 4 / 7', '知识检索推送', '根据需求描述、当前工序、设备映射和厂房约束，实时推送相关知识。')}
    <section class="panel"><div class="panel-head"><h3>知识库检索</h3><span class="pill">实时规则检索 · 可扩展 SVD</span></div>
      <div class="knowledge-grid">${items.map(item => `<article class="knowledge"><div class="knowledge-icon">${item.icon}</div><b>${item.title}</b><p>${esc(item.desc)}</p><span>${item.tag}</span></article>`).join('')}</div>
      <label class="field">补充检索词<input id="query" value="${esc(state.query || `${state.product} ${state.steps.join(' ')} 设备 布局`)}"></label>
      <div class="method-note">当前检索根据需求文本与已确认设备进行关键词/规则匹配；SVD 语义召回为可选扩展，尚未在本原型执行。</div>
      <button class="primary" id="search">检索知识</button><div id="knowledge-result" class="knowledge-result">${esc(items[2].desc)} 可结合厂房尺寸与安全约束继续筛选。</div></section>
      <div class="nav-actions"><button class="soft" id="back">← 上一步</button><button class="primary" id="next">采用知识建议并继续 →</button></div>`;
}

// Agent 3C: generate three layout templates and check bounds and pairwise clearances.
export function generateLayouts(state) {
  const machines = state.machines.map(id => state.equipment.find(machine => machine.id === id)).filter(Boolean);
  const types = ['直线型', 'U 型', '并行型'];
  return types.map((name, kind) => {
    const count = machines.length;
    const placements = [];
    const gap = Math.max(state.safety, .6);
    if (kind === 0) {
      const total = machines.reduce((sum, machine) => sum + machine.w, 0) + (count - 1) * gap;
      let x = Math.max(.3, (state.length - total) / 2);
      machines.forEach(machine => { placements.push({ ...machine, x: x + machine.w / 2, y: state.width / 2 }); x += machine.w + gap; });
    } else {
      const split = Math.ceil(count / 2);
      machines.forEach((machine, index) => {
        const row = kind === 1 ? (index < split ? 0 : 1) : Math.floor(index / Math.ceil(count / 2));
        const group = machines.filter((_, i) => kind === 1 ? (row === 0 ? i < split : i >= split) : Math.floor(i / Math.ceil(count / 2)) === row);
        const rowWidth = group.reduce((sum, item) => sum + item.w, 0) + (group.length - 1) * gap;
        const startX = Math.max(.4, (state.length - rowWidth) / 2);
        const rowIndex = kind === 1 ? (row === 0 ? index : index - split) : index % Math.ceil(count / 2);
        let x = startX;
        for (let i = 0; i < rowIndex; i++) x += group[i].w + gap;
        if (kind === 1 && row === 1) x = startX + rowWidth - (x - startX) - machine.w;
        const y = kind === 1 ? (row === 0 ? state.width * .72 : state.width * .28) : (row === 0 ? state.width * .68 : state.width * .32);
        placements.push({ ...machine, x: x + machine.w / 2, y });
      });
    }
    const violations = [];
    placements.forEach((a, index) => {
      if (a.x - a.w / 2 < 0 || a.x + a.w / 2 > state.length || a.y - a.h / 2 < 0 || a.y + a.h / 2 > state.width) violations.push(`${a.name}超出厂房边界`);
      placements.slice(index + 1).forEach(b => {
        if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap - .01 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap - .01) violations.push(`${a.name}与${b.name}间距不足`);
      });
    });
    const area = placements.reduce((sum, machine) => sum + machine.w * machine.h, 0);
    const transfers = placements.slice(1).map((to, i) => {
      const from = placements[i];
      const dx = Math.sign(to.x-from.x), dy = Math.sign(to.y-from.y);
      const pick = { x: from.x + (dy ? 0 : dx*from.w/2), y: from.y + dy*from.h/2 };
      const drop = { x: to.x - (dy ? 0 : dx*to.w/2), y: to.y - dy*to.h/2 };
      const span = Math.hypot(pick.x-drop.x,pick.y-drop.y);
      const reach = 1;
      const handling = /窑炉|干燥箱|数控|测量机|滚压成型机/.test(from.name+to.name);
      const kind = dy || (handling && span > 2*reach) ? 'cart' : handling ? 'arm' : 'belt';
      const transfer = { from:i, to:i+1, kind, path:[pick,drop], distance:span };
      if (kind === 'arm') transfer.reach = reach;
      if (kind === 'cart') {
        const clearance = state.aisle / 2;
        const start = { x:pick.x+(dy?0:dx*clearance), y:pick.y+dy*clearance };
        const end = { x:drop.x-(dy?0:dx*clearance), y:drop.y-dy*clearance };
        const route = transferRoute(start,end,placements,state.length,state.width,clearance);
        transfer.path = route ? [pick,...route.path,drop] : [];
        transfer.distance = route ? route.distance+2*clearance : null;
        if (!route) violations.push(`工位 ${i+1} → ${i+2}：找不到满足通道宽度的转运路线`);
      }
      return transfer;
    });
    const distance = transfers.reduce((sum, t) => sum + (t.distance ?? 0), 0);
    return { name, placements, transfers, distance, area, feasible: violations.length === 0, violations, score: Math.max(0, Math.round(100 - distance * 1.1 - area * .18 + (kind === 1 ? 7 : 0) - (violations.length ? 40 : 0))) };
  });
}

export function renderLayoutSVG(layout, state) {
  if (!layout?.placements.length) return '';
  const stations = layout.placements;
  const scale = 48; // CSS pixels per metre, identical on both axes.
  const left = Math.floor(Math.min(...stations.map(p => p.x - p.w / 2))) - 1;
  const right = Math.ceil(Math.max(...stations.map(p => p.x + p.w / 2))) + 1;
  const top = Math.ceil(Math.max(...stations.map(p => p.y + p.h / 2))) + 1;
  const bottom = Math.floor(Math.min(...stations.map(p => p.y - p.h / 2))) - 1;
  const width = (right - left) * scale;
  const height = (top - bottom) * scale;
  const x = metres => (metres - left) * scale;
  const y = metres => (top - metres) * scale;
  const styles = {
    belt: { name: '传送带', color: '#395e70', dash: '4 4' },
    arm: { name: '机械臂取放', color: '#99501d', dash: '' },
    cart: { name: '转运车搬运', color: '#326f56', dash: '8 5' }
  };
  function symbol(kind) {
    if (kind === 'arm') return '<path d="M -7 6 H 1 M -4 5 L -6 -2 L 0 -7 L 6 -3 M 6 -3 l 3 -2 M 6 -3 l 1 4"/><circle cx="-6" cy="-2" r="2"/><circle cx="0" cy="-7" r="2"/>';
    if (kind === 'cart') return '<rect x="-8" y="-6" width="16" height="10" rx="2"/><path d="M -6 6 h 3 M 3 6 h 3"/>';
    return '<rect x="-9" y="-4" width="18" height="8" rx="4"/><circle cx="-5" cy="0" r="1"/><circle cx="5" cy="0" r="1"/>';
  }
  const kinds = [...new Set(layout.transfers.map(t => t.kind))];
  const legend = kinds.map(k => `<span><svg width="26" height="22" viewBox="-13 -11 26 22" aria-hidden="true"><g stroke="${styles[k].color}" stroke-width="2" fill="white">${symbol(k)}</g></svg>${styles[k].name}</span>`).join('');
  const belts = layout.transfers.map(({from,to,kind,path:points,reach}) => {
    if (!points.length) return '';
    const path = points.map((p,i) => `${i ? 'L' : 'M'} ${x(p.x)} ${y(p.y)}`).join(' ');
    const segments = points.slice(1).map((end,i) => ({start:points[i],end}));
    const {start,end} = segments.findLast(s => s.start.x!==s.end.x || s.start.y!==s.end.y) ?? segments[0];
    const angle = Math.atan2(y(end.y)-y(start.y),x(end.x)-x(start.x));
    const arrowX = x(end.x)-4*Math.cos(angle), arrowY = y(end.y)-4*Math.sin(angle);
    const middle = segments[Math.floor(segments.length/2)];
    const cx = (x(middle.start.x)+x(middle.end.x))/2, cy = (y(middle.start.y)+y(middle.end.y))/2;
    const horizontal = start.y === end.y;
    const color = styles[kind].color;
    return `<g data-transfer="${kind}"><title>${from+1} → ${to+1} · ${styles[kind].name}</title>${reach ? `<circle cx="${cx}" cy="${cy}" r="${reach*scale}" fill="none" stroke="${color}" stroke-dasharray="3 4"/>` : ''}<path d="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${styles[kind].dash || 'none'}"/><g transform="translate(${cx} ${cy - (horizontal ? 12 : 0)})" stroke="${color}" stroke-width="2" fill="white">${symbol(kind)}</g><path d="M -7 -4 L 1 0 L -7 4 Z" transform="translate(${arrowX} ${arrowY}) rotate(${angle*180/Math.PI})" fill="${color}"/></g>`;
  }).join('');
  const blocks = stations.map((p, i) => `<g><title>${esc(p.name)} · ${p.w} × ${p.h} m</title><rect x="${x(p.x-p.w/2)}" y="${y(p.y+p.h/2)}" width="${p.w*scale}" height="${p.h*scale}" rx="5" fill="white" stroke="${p.c}" stroke-width="2"/><rect x="${x(p.x-p.w/2)}" y="${y(p.y+p.h/2)}" width="${p.w*scale}" height="${p.h*scale}" rx="5" fill="${p.c}" opacity=".2"/><text x="${x(p.x)}" y="${y(p.y)}" dominant-baseline="central" text-anchor="middle" fill="#233646" font-size="20" font-weight="700">${String(i+1).padStart(2,'0')}</text></g>`).join('');
  const key = stations.map((p,i) => `<li><b style="border-color:${p.c}">${String(i+1).padStart(2,'0')}</b><span>${esc(p.name)}<small>${esc(state.steps[i])} · ${p.w} × ${p.h} m</small></span></li>`).join('');
  return `<div class="drawing-scroll" tabindex="0" aria-label="设备区平面图，可滚动查看"><svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(layout.name)}设备布局"><defs><pattern id="metre-grid" width="${scale}" height="${scale}" patternUnits="userSpaceOnUse"><path d="M 0 ${scale} V 0 H ${scale}" fill="none" stroke="#d4dfdc"/></pattern></defs><rect width="100%" height="100%" fill="url(#metre-grid)"/><rect x="${x(0)}" y="${y(state.width)}" width="${state.length*scale}" height="${state.width*scale}" fill="none" stroke="#6a7874" stroke-width="2"/>${belts}${blocks}</svg></div>
    <div class="drawing-legend">${legend}<span>➜ 物料流向</span><span><i class="metre-key" style="width:${scale}px"></i> 1 m</span><span>每格 1 × 1 m · 设备区局部图</span></div><ol class="drawing-stations">${key}</ol><details><summary>查看各段搬运与距离</summary><ul>${layout.transfers.map(t => `<li>工位 ${t.from+1} → ${t.to+1} · ${styles[t.kind].name} · ${t.distance === null ? '无可行路线' : t.distance.toFixed(1)+' m'}${t.reach ? ` · 示例可达半径 ${t.reach} m` : ''}</li>`).join('')}</ul></details>`;

}

export function renderOptimizationPage(state) {
  const layout = state.layouts[state.picked];
  return `${sectionTitle('阶段 5 / 7', '方案自动优化求解', '生成多种布局候选，按物流距离、占地和安全约束进行比较。')}
    <section class="panel"><div class="panel-head"><h3>优化问题定义</h3><span class="pill">第 8 章：混合协同优化思路</span></div>
      <div class="inputs-grid"><label class="field">优化算法<select id="algorithm"><option value="slp">SLP 工艺流初始布局 + CSP 约束筛选（当前运行）</option><option value="nsga">NSGA-II 多目标优化（待接入）</option><option value="pso">PSO 粒子群优化（待接入）</option></select></label><label class="field">候选方案数量<input type="number" value="3" disabled></label>
      <label class="field">目标 1 · 物流距离权重<input type="range" value="${state.weights.flow}" data-weight="flow"></label><label class="field">目标 2 · 空间利用权重<input type="range" value="${state.weights.area}" data-weight="area"></label></div>
      <div class="method-note">当前执行的是 SLP 式工艺流初始排布 + 几何硬约束校核 + 三种布局模板对比。教材第 6 章量词约束满足可用于可行域/边界判定；第 8 章混合协同优化提供多层求解思路。NSGA-II 用非支配排序与拥挤距离保留多目标折中解，适合距离/面积目标；PSO 可用于连续坐标搜索。NSGA-II/PSO 尚未在本页面运行。参考：Deb et al. (2002), NSGA-II；设施布局多目标研究提出 sequence-pair、ε-constraint 与多目标模拟退火等建模路线。</div>
      <div class="source-links"><a href="https://ieeexplore.ieee.org/document/996017" target="_blank" rel="noreferrer">NSGA-II 原始论文 (IEEE)</a><a href="https://www.sciencedirect.com/science/article/pii/S0360835215003861" target="_blank" rel="noreferrer">多目标设施布局方法研究</a></div><button class="primary" id="optimize">✳ 生成并评价布局候选</button></section>
    ${state.ran ? `<section class="panel"><div class="panel-head"><h3>候选布局 · ${layout?.name || ''}</h3><span class="pill">${layout?.feasible ? '约束可行' : '存在约束冲突'}</span></div>
      <div class="layout-canvas">${renderLayoutSVG(layout, state)}</div><div class="layout-tabs">${state.layouts.map((item, index) => `<button data-layout="${index}" class="${index === state.picked ? 'active' : ''}">${item.name} · ${item.score}分</button>`).join('')}</div>
      <div class="metrics"><span>物流距离 <b>${layout?.distance.toFixed(1)} m</b></span><span>设备占地 <b>${layout?.area.toFixed(1)} m²</b></span><span>硬约束 <b>${layout?.feasible ? '通过' : '未通过'}</b></span></div>${layout?.violations.length ? `<div class="warning">${layout.violations.join('；')}</div>` : ''}</section>` : ''}
    <div class="nav-actions"><button class="soft" id="back">← 上一步</button><button class="primary" id="next" ${state.ran ? '' : 'disabled'}>进入方案评价 →</button></div>`;
}
