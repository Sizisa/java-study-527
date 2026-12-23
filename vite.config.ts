import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import tw from '@tailwindcss/vite'
export default defineConfig({plugins:[vue(),tw()],build:{modulePreload:false}})
