var express = require('express');
var router = express.Router();
// 要支持上下文非常简单，就是拿一个数组存储用户的问题和回答，同时发布给大模型
const conversions = []; // 接收用户问题 {role: 'user', content: '问题'}
/* GET home page. */
router.post('/ask', async function (req, res, next) {
  const { question } = req.body;
  // 接下来需要将用户内容放到提示词模版
  // const prompt = `你是一个专业的中文智能助手，无论用户提出的问题是何种语言，都必须使用纯中文回答，禁止使用任何英文。请精准、简洁地回答用户问题。用户问题：${question}`;
  let prompt = [
    '你是一个专业的中文智能助手，无论用户提出的问题是何种语言，都必须使用纯中文回答，禁止使用任何英文。请精准、简洁地回答用户问题。',
    ...conversions.map(item => `${item.role === 'user' ? '用户' : 'AI'}: ${item.content}`),
    `用户问题：${question}`,
  ].join('\n');
  // 调用大模型接口
  const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama3',
      prompt,
      stream: true, // 流式传输
    }),
  });
  // 需要先设置一下响应头
  res.setHeader('Content-Type', 'text/event-stream'); // 告诉浏览器这个是流式传输
  res.setHeader('Cache-Control', 'no-cache'); // 防止浏览器缓存
  const reader = response.body.getReader(); // 流式信息

  const decoder = new TextDecoder('utf-8'); // 解码器
  let fullMessages = ''; // 用于存储完整对话内容
  while (true) {
    const { done, value } = await reader.read(); // 读取流式信息
    if (done) break; // 读取完成
    const chunk = decoder.decode(value, { stream: true }); // 解码值,需要stream:true来保流式数据的解码完整性
    const lines = chunk.split('\n').filter(line => line.trim()); // 去除空格字符并形成数组
    for (const line of lines) {
      try {
        const json = JSON.parse(line); // 解析json
        if (json.response) {
          fullMessages += json.response;
          res.write(`${JSON.stringify({ response: json.response })}\n`);
        }
      } catch (error) {
        console.error(error);
      }
    }
  }
  // 将这一次对话全部记录在conversions中
  conversions.push({ role: 'user', content: question }, { role: 'assistant', content: fullMessages });
  // 只记录前20次对话
  if (conversions.length > 20) {
    conversions.splice(0, conversions.length - 20);
  }
  res.end();
  // const result = await response.json();
  // // 向客户端返回结果
  // res.json({
  //   answer: result.response,
  // });
});

// 用户看到回话的历史记录
router.get('/history', function (req, res, next) {
  res.json({
    conversions,
  });
});
// 清空对话历史记录
router.post('/clear', function (req, res, next) {
  conversions.length = 0;
  res.json({
    message: '对话历史已清空',
  });
});
module.exports = router;
