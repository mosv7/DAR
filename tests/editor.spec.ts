import {test,expect} from '@playwright/test'
test('studio shell',async({page})=>{await page.goto('/');await expect(page).toHaveTitle('DAR / Studio');await expect(page.locator('header')).toContainText('DAR / Studio');await page.screenshot({path:process.env.TEMP+'/dar-foundation.png'})})
