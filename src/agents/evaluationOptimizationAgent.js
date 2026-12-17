import { esc, sectionTitle } from './shared.js?v=17';
import { renderLayoutSVG } from './layoutGenerationAgent.js?v=17';

// Agent 4: compare candidate layouts against the current evaluation indicators.
export function renderEvaluationPage(state) {
  const layouts = state.layouts.length ? state.layouts : [{ name: '尚未生成方案', score: '—', distance: 0, area: 0, feasible: false }];
  return `${sectionTitle('阶段 6 / 7', '方案评价与筛选', '综合比较候选布局，展示不同目标之间的权衡，而不是只给一个黑箱分数。')}
    <section class="panel"><div class="panel-head"><h3>评价指标与权重</h3><span class="pill">用户可调整</span></div>
      <div class="score-grid">${[['物流效率','运输距离越短越好',40],['空间利用','占地更紧凑越好',25],['安全裕度','通道与设备间距',25],['设备成本','设备投入越低越好',10]].map((item, index) =>
        `<article class="score-card"><b>${item[0]}</b><small>${item[1]}</small><input type="range" min="0" max="100" value="${state.scoreWeights[index]}" data-score="${index}"><strong id="score-${index}">${state.scoreWeights[index]}%</strong></article>`).join('')}</div>
      <div class="method-note">评分仅按当前几何演示指标归一化；FCM 聚类、Pareto 前沿图为后续扩展项。</div></section>
    <section class="panel"><h3>方案对比</h3><div class="compare">${layouts.map((layout, index) =>
      `<button class="compare-card ${state.picked === index ? 'active' : ''}" data-layout="${index}"><b>${layout.name}</b><strong>${layout.score}<small>分</small></strong><span>物流 ${layout.distance.toFixed?.(1) || '—'} m · 占地 ${layout.area.toFixed?.(1) || '—'} m²</span><em>${layout.feasible ? '约束通过' : '查看约束'}</em></button>`).join('')}</div></section>
    <div class="nav-actions"><button class="soft" id="back">← 上一步</button><button class="primary" id="next" ${state.layouts.length ? '' : 'disabled'}>确认候选方案 →</button></div>`;
}

// Agent 4: save the selected solution locally and prepare the design summary.
export function renderClosurePage(state) {
  const layout = state.layouts[state.picked];
  return `${sectionTitle('阶段 7 / 7', '方案确定与知识闭环', '确认最终布局，导出设计摘要，并将本次方案保存为后续可复用的案例。')}
    <div class="cols"><section class="panel"><h3>最终方案</h3>${layout ? `<div class="final-preview">${renderLayoutSVG(layout, state)}</div><p><b>${layout.name}</b> · 评分 ${layout.score} · ${layout.feasible ? '约束通过' : '存在约束冲突'}</p>` : '尚无方案，请先完成阶段 5。'}
      <label class="field">方案备注<textarea id="memo" placeholder="记录本方案的设计取舍">${esc(state.memo || '')}</textarea></label>
      <button class="primary" id="save" ${layout ? '' : 'disabled'}>确认方案并存入案例库</button><button class="soft" id="download">导出设计摘要</button>${state.saved ? '<div class="success">已保存到本地案例库，可在本次浏览器会话中查看。</div>' : ''}</section>
      <section class="panel"><h3>知识闭环记录</h3><div class="closure-list"><p>✓ 用户需求：${esc(state.request || state.product)}</p><p>✓ 工序链：${state.steps.map(esc).join(' → ')}</p><p>✓ 设备映射与最终布局已关联</p><p>○ 用户确认/修改意见将沉淀为案例标签</p></div>
      <div class="method-note">案例目前保存在浏览器本地，不会自动上传服务器或 GitHub。</div></section></div>
      <div class="nav-actions"><button class="soft" id="back">← 上一步</button><button class="soft" id="restart">新建设计</button></div>`;
}
