<script setup lang="ts">
import { ref, nextTick, reactive } from 'vue';
const inputRef = ref('')
const messages = ref<{ role: 'user' | 'bot', text: string }[]>([])
const chatBox = ref<HTMLElement | null>(null)
const loading = ref(false) // 控制loading显示
async function handleSubmit() {
  // 1.获取用户输入的问题
  const question = inputRef.value
  if (!question) return
  // 2.将用户输入的问题添加到消息列表中
  messages.value.push({ role: 'user', text: question })
  // 3.清空输入框
  inputRef.value = ''
  loading.value = true
  // 4.让聊天页面做一个滚动
  await nextTick()
  chatBox.value?.scrollTo({ top: chatBox.value.scrollHeight, behavior: 'smooth' })
  // 5.发送请求给后端，获取回答
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ question })
  })
  const reader = response.body?.getReader();
  const decoder = new TextDecoder('utf-8'); // 解码器
  let botMessages = '' // 用来拼接大模型的返回的内容
  const botReactive = reactive({ role: 'bot' as const, text: '' })
  messages.value.push(botReactive) // 将消息推入消息列表

  if (!reader) {
    loading.value = false
    console.error('响应流为空')
  } else {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break;
      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n').filter(line => line.trim())
      for (const line of lines) {
        try {
          const data = JSON.parse(line)
          if (data.response) {
            // 只要有消息就关闭loading 
            if (loading.value) {
              loading.value = false
            }
            botMessages += data.response
            botReactive.text = botMessages
            // 7.让聊天页面做一个滚动
            await nextTick()
            chatBox.value?.scrollTo({ top: chatBox.value.scrollHeight, behavior: 'smooth' })
          }
        } catch (error) {
          console.error('解析错误', error)
        }
      }
    }
  }


  // const data = await response.json()
  // // 6.将回答添加到消息列表中
  // messages.value.push({ role: 'bot', text: data.answer })
  loading.value = false

}
</script>

<template>
  <div class="chat-container">
    <div class="chat-header">AI助手</div>
    <!-- 消息列表 -->
    <div class="chat-box" ref="chatBox">
      <div v-for="(msg, index) in messages" :key="index" :class="['chat-msg', msg.role]">
        <div class="bubble">
          <span class="role-label">{{ msg.role === 'user' ? '我' : 'AI' }}</span>
          <div class="text">{{ msg.text }}</div>
        </div>
      </div>
      <!-- loading -->
      <div v-if="loading" class="chat-msg bot">
        <div class="bubble">
          <span class="role-label">AI</span>
          <div class="text">正在思考 <span class="dot">.</span><span class="dot">.</span><span class="dot">.</span></div>
        </div>
      </div>
    </div>
    <form class="input-area" @submit.prevent="handleSubmit">
      <input type="text" v-model.trim="inputRef" placeholder="请输入您的问题...." />
      <button type="submit">发送</button>
    </form>
  </div>
</template>

<style scoped>
  .chat-container {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    background: #ffffff;
    border-left: 1px solid #eee;
    border-right: 1px solid #eee;
  }

  .chat-header {
    text-align: center;
    padding: 16px;
    font-size: 20px;
    font-weight: bold;
    border-bottom: 1px solid #ddd;
    background: #f7f7f7;
  }

  .chat-box {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    background-color: #f5f5f5;
    display: flex;
    flex-direction: column;
  }

  .chat-msg {
    display: flex;
    margin-bottom: 12px;
  }

  .chat-msg.user {
    justify-content: flex-end;
  }

  .chat-msg.bot {
    justify-content: flex-start;
  }

  .bubble {
    max-width: 70%;
    padding: 10px 14px;
    border-radius: 18px;
    line-height: 1.4;
    position: relative;
  }

  .chat-msg.user .bubble {
    background: #daf1ff;
    color: #333;
    border-bottom-right-radius: 4px;
  }

  .chat-msg.bot .bubble {
    background: #e6e6e6;
    color: #222;
    border-bottom-left-radius: 4px;
  }

  .role-label {
    font-size: 12px;
    color: #666;
    display: block;
    margin-bottom: 4px;
  }

  .input-area {
    display: flex;
    padding: 12px;
    border-top: 1px solid #ddd;
    background: #fff;
  }

  .input-area input {
    flex: 1;
    padding: 10px 14px;
    border: 1px solid #ccc;
    border-radius: 20px;
    font-size: 16px;
    outline: none;
  }

  .input-area button {
    margin-left: 10px;
    padding: 10px 18px;
    font-size: 16px;
    border: none;
    border-radius: 20px;
    background-color: #007bff;
    color: white;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  .input-area button:hover {
    background-color: #0056b3;
  }

  .input-area button:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }

  .dot {
    animation: blink 1s infinite;
  }

  .dot:nth-child(2) {
    animation-delay: 0.2s;
  }

  .dot:nth-child(3) {
    animation-delay: 0.4s;
  }

  @keyframes blink {

    0%,
    80%,
    100% {
      opacity: 0;
    }

    40% {
      opacity: 1;
    }
  }
</style>
