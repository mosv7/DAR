import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'tests',testMatch:'**/*.spec.ts',timeout:120000,workers:1,use:{baseURL:'http://127.0.0.1:5188',viewport:{width:1366,height:768},launchOptions:{args:['--enable-unsafe-swiftshader']}},webServer:{command:'pnpm preview --host 127.0.0.1 --port 5188 --strictPort',url:'http://127.0.0.1:5188'}})
