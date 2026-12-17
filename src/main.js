import { stages } from './agents/shared.js?v=17';
import { analyzeDemand, renderRequirementsPage, suggestedRequest } from './agents/requirementsAgent.js?v=17';
import { renderEquipmentPage } from './agents/processEquipmentAgent.js?v=17';
import {
  generateLayouts, getKnowledge, renderConstraintsPage, renderKnowledgePage, renderOptimizationPage
} from './agents/layoutGenerationAgent.js?v=17';
import { renderClosurePage, renderEvaluationPage } from './agents/evaluationOptimizationAgent.js?v=17';

// Part 1 of 5: team lead's application shell, shared state, and Agent orchestration.
const app = document.querySelector('#app');
let state = {
  stage: 0, request: suggestedRequest('饮料包装生产线'), drafts: {}, analyzed: false,
  product: '饮料包装生产线', steps: [], unlocked: 0, equipment: [], needs: [], stations: [], relationships: [],
  machines: [], confirmed: false, layouts: [], picked: 0,
  saved: false, length: 30, width: 16, safety: 1, aisle: 1.5,
  weights: { flow: 40, area: 25, safety: 25, cost: 10 }, scoreWeights: [40, 25, 25, 10],
  ran: false, query: '', memo: ''
};

function renderShell(content) {
  app.innerHTML = `<header class="top"><div class="logo">⬡</div><div><b>产线智设</b><small>INTELLIGENT PRODUCTION LINE DESIGN</small></div><span class="top-status">● 系统就绪</span><button class="outline" id="help">帮助</button></header>
    <main><div class="hero"><div><div class="kicker">智能设计工作流 · 方案 B</div><h1>模块化智能生产线设计系统</h1><p>从需求到布局与知识闭环，七个阶段协同完成方案设计。</p></div><div class="hero-tag">多智能体协同 <b>4 Agents</b></div></div>
      <div class="workspace-grid"><nav class="stages"><div class="rail-label">設計流程 <small>DESIGN FLOW</small></div>${stages.map((name, index) =>
        `<button data-stage="${index}" ${index > state.unlocked ? 'disabled' : ''} class="stage ${index === state.stage ? 'current' : ''} ${index < state.stage ? 'passed' : ''}"><i>${index < state.stage ? '✓' : String(index + 1).padStart(2, '0')}</i><span>${name}</span><em>${index === state.stage ? '当前步骤' : index < state.stage ? '已完成' : '待开始'}</em></button>`).join('')}</nav>
        <div class="stage-content">${content}<footer>课程案例流程映射 · 方案计算为可复现的本地演示逻辑 · 需结合实际设备数据校核</footer></div></div></main>`;
  app.querySelectorAll('[data-stage]').forEach(button => button.onclick = () => { state.stage = +button.dataset.stage; render(); });
  app.querySelector('#help').onclick = () => alert('七阶段依次完成设计，阶段导航可回看已填写内容。');
}

function render() {
  state.unlocked = Math.max(state.unlocked, state.stage);
  const pages = [renderRequirementsPage, renderEquipmentPage, renderConstraintsPage,
    renderKnowledgePage, renderOptimizationPage, renderEvaluationPage, renderClosurePage];
  renderShell(pages[state.stage](state));
  bindInteractions();
}

function bindInteractions() {
  for (const control of app.querySelectorAll('[data-need], [data-need-weight]')) {
    control.onchange = () => {
      if (control.type === 'checkbox') state.needs[control.dataset.need].selected = control.checked;
      else state.needs[control.dataset.needWeight].weight = Number(control.value);
      state.unlocked = 0;
      state.layouts = [];
      state.ran = state.saved = false;
      render();
    };
  }
  app.querySelectorAll('#back').forEach(button => button.onclick = () => { state.stage = Math.max(0, state.stage - 1); render(); });
  app.querySelectorAll('#next').forEach(button => button.onclick = () => { state.stage = Math.min(6, state.stage + 1); render(); });

  app.querySelector('#product')?.addEventListener('change', event => {
    state.drafts[state.product] = app.querySelector('#request').value;
    state.product = event.target.value;
    state.request = state.drafts[state.product] ?? suggestedRequest(state.product);
    state.layouts = [];
    state.ran = false; state.saved = false; state.unlocked = state.stage;
    state.confirmed = false;
    state.saved = false;
    state.needs = [];
    state.stations = [];
    state.relationships = [];
    state.unlocked = 0;
    state.analyzed = false;
    render();
  });
  app.querySelector('#request')?.addEventListener('input', event => {
    state.request = event.target.value;
    app.querySelector('#next').disabled = true;
    app.querySelectorAll('[data-stage]').forEach(button => { button.disabled = +button.dataset.stage > 0; });
    state.unlocked = 0;
    state.analyzed = false;
  });
  app.querySelector('#analyze')?.addEventListener('click', () => {
    state.product = app.querySelector('#product').value;
    state.request = app.querySelector('#request').value;
    const draft = analyzeDemand(state.product, state.request);
    state.equipment = draft.equipment;
    state.steps = draft.steps;
    state.machines = draft.machines;
    state.needs = draft.needs;
    state.stations = draft.stations;
    state.relationships = draft.relationships;
    state.unlocked = 0;
    state.query = '';
    state.memo = '';
    state.saved = false;
    state.confirmed = false;
    state.analyzed = true;
    state.layouts = [];
    state.ran = false; state.saved = false; state.unlocked = state.stage;
    render();
  });

  app.querySelector('#add-process')?.addEventListener('click', () => {
    const host = app.querySelector('.mapping-bottom');
    if (host.querySelector('.inline-step')) return;
    const form = document.createElement('div');
    form.className = 'inline-step';
    form.innerHTML = `<input aria-label="工序名称" placeholder="输入工序名称"><select aria-label="匹配设备">${state.equipment.map(machine => `<option value="${machine.id}">${machine.name}</option>`).join('')}</select><button type="button">加入工艺链</button>`;
    host.before(form);
    form.querySelector('button').onclick = () => {
      const name = form.querySelector('input').value.trim();
      if (!name) { form.querySelector('input').focus(); return; }
      state.steps.push(name);
      state.machines.push(form.querySelector('select').value);
      state.layouts = [];
      state.ran = false; state.saved = false; state.unlocked = state.stage;
      render();
    };
  });
  app.querySelector('#confirm-equip')?.addEventListener('click', () => { state.confirmed = true; state.stage = 2; render(); });
  app.querySelector('#to-constraints')?.addEventListener('click', () => { state.confirmed = true; state.stage = 2; render(); });
  app.querySelector('#save-constraints')?.addEventListener('click', () => {
    state.length = +app.querySelector('#length').value;
    state.width = +app.querySelector('#width').value;
    state.safety = +app.querySelector('#safety').value;
    state.aisle = +app.querySelector('#aisle').value;
    state.layouts = []; state.ran = false; state.saved = false; state.unlocked = 3;
    state.stage = 3;
    render();
  });

  app.querySelector('#search')?.addEventListener('click', () => {
    state.query = app.querySelector('#query').value.trim();
    const query = state.query || state.product;
    const hits = getKnowledge(state).filter(item =>
      (item.title + item.desc + item.tag).toLowerCase().includes(query.toLowerCase()) ||
      query.split(/[\s、，,]+/).some(word => word.length > 1 && (item.title + item.desc + item.tag).toLowerCase().includes(word)));
    const result = app.querySelector('#knowledge-result');
    result.textContent = hits.length ? hits.map(item => `${item.title}：${item.desc}`).join(' ｜ ') : `未找到完全匹配项。当前工艺链为：${state.steps.join(' → ')}`;
    result.classList.add('highlight');
  });

  app.querySelector('#optimize')?.addEventListener('click', () => {
    state.layouts = generateLayouts(state);
    state.unlocked = 4; state.saved = false;
    state.ran = true;
    state.picked = 0;
    render();
  });
  app.querySelectorAll('[data-layout]').forEach(button => button.onclick = () => { state.picked = +button.dataset.layout; state.saved = false; render(); });
  app.querySelectorAll('[data-map]').forEach(select => select.onchange = () => {
    const index = +select.dataset.map;
    state.machines[index] = select.value;
    const description = select.closest('.mapping-row')?.querySelector('small');
    if (description) description.textContent = state.equipment.find(machine => machine.id === select.value)?.func || '';
    state.layouts = [];
    state.ran = false; state.saved = false; state.unlocked = state.stage;
    render();
  });
  app.querySelectorAll('[data-process-row]').forEach(row => {
    row.addEventListener('dragstart', event => {
      event.dataTransfer.setData('text/plain', row.dataset.processRow);
      event.dataTransfer.effectAllowed = 'move';
      row.classList.add('dragging');
    });
    row.addEventListener('dragend', () => row.classList.remove('dragging'));
    row.addEventListener('dragover', event => { event.preventDefault(); row.classList.add('drag-over'); });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', event => {
      event.preventDefault();
      row.classList.remove('drag-over');
      const from = Number(event.dataTransfer.getData('text/plain'));
      const to = Number(row.dataset.processRow);
      if (!Number.isInteger(from) || from === to) return;
      const [step] = state.steps.splice(from, 1);
      const [machine] = state.machines.splice(from, 1);
      state.steps.splice(to, 0, step);
      state.machines.splice(to, 0, machine);
      state.layouts = [];
      state.ran = false; state.saved = false; state.unlocked = state.stage;
      render();
    });
  });
  app.querySelectorAll('[data-weight]').forEach(input => input.oninput = () => { state.weights[input.dataset.weight] = +input.value; });
  app.querySelectorAll('[data-score]').forEach(input => input.oninput = () => {
    const index = +input.dataset.score;
    state.scoreWeights[index] = +input.value;
    const output = app.querySelector(`#score-${index}`);
    if (output) output.textContent = `${input.value}%`;
  });

  app.querySelector('#save')?.addEventListener('click', () => {
    state.memo = app.querySelector('#memo').value;
    state.saved = true;
    localStorage.setItem('lineflow-case', JSON.stringify({ request: state.request, steps: state.steps, layout: state.layouts[state.picked], memo: state.memo }));
    render();
  });
  app.querySelector('#download')?.addEventListener('click', () => {
    const text = `智能生产线设计摘要\n需求：${state.request}\n工序：${state.steps.join(' → ')}\n布局：${state.layouts[state.picked]?.name || '未生成'}\n指标：物流距离 ${state.layouts[state.picked]?.distance.toFixed(1) || '-'} m；设备占地 ${state.layouts[state.picked]?.area.toFixed(1) || '-'} m²\n备注：${state.memo || ''}`;
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    anchor.download = '生产线设计摘要.txt';
    anchor.click();
  });
  app.querySelector('#restart')?.addEventListener('click', () => {
    state = { ...state, stage: 0, request: suggestedRequest(state.product), drafts: {}, analyzed: false,
      steps: [], unlocked: 0, equipment: [], needs: [], stations: [], relationships: [], machines: [], layouts: [], ran: false, saved: false, memo: '' };
    render();
  });
}

render();
