# Agent 接口约定（初稿）

## 通用规则

- 字符编码：UTF-8；数据可用 JSON 表示。
- 长度：米；面积：平方米；物流流量：无量纲相对值，暂无数据时可使用 1.0 并注明为演示值。
- 厂房坐标原点在左下角；x 向右，y 向上。
- 设备位置采用中心点坐标；旋转角度为 0/90/180/270 度。
- 顶层对象尽量包含 `project_id`，便于追踪一次设计任务。

## 建议调用接口

```python
def run(input_data: dict) -> dict:
    """执行当前 Agent，并返回可 JSON 序列化的字典。"""
```

## 数据流

1. 需求 Agent 输出 `factory`、`process_steps`、`objectives`、`constraints`。
2. 设备 Agent 接收需求，输出 `equipment`、`process_flow`。
3. 布局 Agent 接收厂房与设备信息，输出 `layouts`；每个布局包含 `layout_id`、`layout_type`、`placements`。
4. 评价 Agent 接收需求、设备和候选布局，输出每个方案的 `feasible`、`violations`、`metrics`、`score`、`recommendation`，并给出 `best_layout_id` 与 `feedback`。

## 版本说明

本文件为接口初稿。首次组内确认后，字段变更需同步更新并通知所有 Agent 负责人。
