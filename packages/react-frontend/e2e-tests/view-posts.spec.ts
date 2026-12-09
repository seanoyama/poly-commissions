import { test, expect } from '@playwright/test';

test('check posts heading', async ({ page }) => {
  await page.goto(`polycommissions.vercel.app/posts`);

  // expect heading to have "Posts"
  await expect(page.getByRole('heading', { name: 'Posts' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Create a listing' })).toBeVisible();
});

test('messages link', async ({ page }) => {
  await page.goto(`polycommissions.vercel.app/`);

  await page.getByRole('link', { name: 'Messages' }).click();

  await expect(page.getByRole('heading', { name: 'Messages' })).toBeVisible();
});

test('login and profile page', async ({page})=> {
  
  // navigate to login page
  await page.goto('polycommissions.vercel.app/login')

  //fill email and password with usertest credentials
  await page.getByLabel('Email').fill('usertest@calpoly.edu');
  await page.getByLabel('Password').fill('usertest');
  // submit credentials
  await page.getByRole('button', { name: 'Log in' }).click();

  // switch to posts page to refresh page
  await page.goto('polycommissions.vercel.app/posts');
  // navigate to personalized profile page
  await page.getByRole('link', { name: 'Profile' }).click();

  // expect profile page to display name
  await expect(page.getByRole('heading', { name: 'Name: usertest' })).toBeVisible();

})

test('usertest chat with Test User', async ({page})=>{
  // 
  //NOTE: login sequence is identical to test "login and profile page"
  // 
  // navigate to login page
  await page.goto('polycommissions.vercel.app/login')
  await page.getByLabel('Email').fill('usertest@calpoly.edu');
  await page.getByLabel('Password').fill('usertest');
  await page.getByRole('button', { name: 'Log in' }).click();

  // refresh page by navigating to posts
  await page.goto('polycommissions.vercel.app/posts')

  // check if usertest already has messages with Test User
  await page.goto('polycommissions.vercel.app/messages')

  await expect(page.getByRole('link', {name: 'Chat with Test User and usertest'}).first()).toBeVisible();


})