<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ zh: Boolean })
const t = (en, cn) => props.zh ? cn : en
const selected = ref(0)
const paths = [
  {
    label: t('Reload', '刷新页面'),
    request: 'GET /tasks/T9',
    tasks: 'T9 · Running',
    result: t('Load the saved snapshot through fragment 18. Resume T9 at 19.',
      '用服务端快照恢复前 18 个片段，从第 19 个继续接收 T9。')
  },
  {
    label: t('Retry', '重试提交'),
    request: 'POST /conversations/C7/turns · K1',
    tasks: 'T9 · Running',
    result: t('The same input and key return T9. Fetch its progress separately. No second answer is created.',
      '输入和键都相同，服务端返回 T9。进度需另行读取，没有创建第二条回答。')
  },
  {
    label: t('Regenerate', '重新生成'),
    request: 'POST /conversations/C7/turns · K2',
    tasks: 'T9 · Running / T10 · Pending',
    result: t('A new key starts another candidate. Here T9 continues separately. Only T10 can update the new answer.',
      '新键产生另一条候选回答。本例让 T9 独立继续，只有 T10 能更新新回答。')
  },
  {
    label: t('Interrupt', '打断生成'),
    request: 'POST /tasks/T9/cancel',
    tasks: 'T9 · Cancelled',
    result: t('Assume cancellation wins the race. Keep the 18 saved fragments as an incomplete reply. If completion won, the final status would be Completed.',
      '假设执行方先确认取消，已保存的 18 个片段标为未完成。若任务先完成，最终状态就会是 Completed。')
  }
]
const path = computed(() => paths[selected.value])
</script>

<template>
  <div class="trace">
    <p>{{ t('Compare four alternatives from the same starting point. T9 was submitted with K1. The server has saved 18 fragments and the browser shows 12.',
      '从同一起点比较四种操作。T9 由 K1 提交，服务端已保存 18 个片段，浏览器显示了 12 个。') }}</p>
    <div class="choices" role="group" :aria-label="t('Choose one action', '选择一种操作')">
      <button v-for="(option, i) in paths" :key="i" type="button"
        :aria-pressed="selected === i" @click="selected = i">{{ option.label }}</button>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <p>{{ t('Request', '请求') }} <code>{{ path.request }}</code></p>
      <p>{{ t('Tasks', '任务') }} <strong>{{ path.tasks }}</strong></p>
      <p>{{ path.result }}</p>
    </div>
  </div>
</template>

<style scoped>
.trace { padding: 1rem 1.2rem; border-radius: 10px; background: var(--vp-c-bg-soft); }
.trace p { margin: 0.5rem 0; }
.choices { display: flex; gap: 0.5rem; flex-wrap: wrap; margin: 1rem 0; }
.choices button { border: 1px solid var(--vp-c-brand-1); color: var(--vp-c-brand-1); padding: 0.3rem 0.8rem; border-radius: 6px; font-weight: 600; }
.choices button[aria-pressed=true] { background: var(--vp-c-brand-3); color: white; }
.choices button:focus-visible { outline: 2px solid var(--vp-c-text-1); outline-offset: 3px; }
.trace code { overflow-wrap: anywhere; white-space: normal; }
</style>
