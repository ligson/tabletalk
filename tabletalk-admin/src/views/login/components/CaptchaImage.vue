<script setup lang="ts">
import { ref, watch } from 'vue'
const props = defineProps<{ question?: string }>()
defineEmits<{ reload: [] }>()
const canvas = ref<HTMLCanvasElement>()
watch(
  () => props.question,
  (question) => {
    if (!question) return
    const ctx = canvas.value?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, 240, 88)
    ctx.strokeStyle = '#acd9cc'
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      ctx.moveTo(0, Math.random() * 88)
      ctx.lineTo(240, Math.random() * 88)
      ctx.stroke()
    }
    ctx.fillStyle = '#12574d'
    ctx.font = 'bold 36px monospace'
    ctx.fillText(question, 20, 56)
  },
  { flush: 'post' },
)
</script>
<template>
  <button
    type="button"
    class="captcha"
    title="点击换一张"
    @click="$emit('reload')"
  >
    <canvas
      v-show="question"
      ref="canvas"
      width="240"
      height="88"
      :aria-label="question"
    ></canvas
    ><span v-if="!question">重新加载</span>
  </button>
</template>
<style scoped>
.captcha {
  padding: 0;
  background: #e8f6f0;
  min-width: 120px;
  height: 44px;
  border-radius: 8px;
  overflow: hidden;
}
.captcha canvas {
  width: 120px;
  height: 44px;
}
</style>
