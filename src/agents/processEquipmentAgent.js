import { esc, sectionTitle } from './shared.js?v=17';

export function renderEquipmentPage(state) {
  const rows = state.steps.map((step, index) => `<div class="mapping-row" draggable="true" data-process-row="${index}">
    <span class="drag-handle" aria-label="拖动调整工序顺序" title="拖动调整工序顺序">⠿</span><span class="step-no">${String(index + 1).padStart(2, '0')}</span>
    <b>${esc(step)}</b><span class="map-arrow">→</span><select data-map="${index}" aria-label="${esc(step)}对应设备">${state.equipment.map(machine =>
      `<option ${state.machines[index] === machine.id ? 'selected' : ''} value="${machine.id}">${machine.name}</option>`).join('')}</select>
    <small>${state.equipment.find(machine => machine.id === state.machines[index])?.func || ''}</small></div>`).join('');
  return `${sectionTitle('阶段 2 / 7', '功构映射建模', '将工艺功能需求（FR）映射到设备结构与设计参数（DP）。')}
    <section class="panel"><div class="panel-head"><h3>工序与设备功能映射</h3></div>
      <div class="mapping-head"><span></span><span>序号</span><span>工艺功能（FR）</span><span></span><span>设备模块（DP）</span><span>设备能力说明</span></div>${rows}
      <div class="mapping-bottom"><button class="soft" id="add-process">＋ 添加工序</button><span>系统按工序语义与设备能力自动匹配，仍可手动覆盖。</span><button class="primary" id="to-constraints">映射确认 →</button></div></section>
    <section class="panel two"><div><h3>需求输入</h3><p>${esc(state.request || state.product)}</p><h4>已确认的设计要求</h4><ul>${state.needs.filter(n => n.selected !== false).map(n => `<li>${esc(n.text)}（权重 ${n.weight}）</li>`).join('')}</ul></div><div><h3>映射逻辑</h3><p>工序功能作为 FR；设备类型、占地尺寸、处理能力作为 DP 候选属性。</p></div></section>
    <div class="nav-actions"><button class="soft" id="back">← 上一步</button><button class="primary" id="confirm-equip">确认设备并继续 →</button></div>`;
}
