import { createApp } from 'vue'
import '@fontsource-variable/dm-sans'
import ChatApp from './features/chat/ChatApp.vue'
import './features/chat/chat.css'

createApp(ChatApp).mount('#chat')
