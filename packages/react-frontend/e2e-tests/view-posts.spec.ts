import { test, expect, type Page } from '@playwright/test';

const api = 'https://poly-commissions.onrender.com';
const otherUserId = '11111111-1111-4111-8111-111111111111';

async function loginWithFixtures(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('usertest@calpoly.edu');
  await page.getByLabel('Password').fill('usertest');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Logged in as usertest@calpoly.edu.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', /\/users\/(?!undefined)[^/]+$/);
  const userId = (await page.getByRole('link', { name: 'Profile' }).getAttribute('href'))!.split('/').pop()!;

  await page.route(`${api}/users/*`, async (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    await route.fulfill({ json: { id, name: id === otherUserId ? 'Test User' : 'usertest', email: 'usertest@calpoly.edu' }, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.route(`${api}/chats?*`, async (route) => {
    await route.fulfill({ json: [{ id: 'test-chat', user_one: otherUserId, user_two: userId, post_id: 'test-post' }], headers: { 'Access-Control-Allow-Origin': '*' } });
  });
}

test('check posts heading', async ({ page }) => {
  await page.goto('/posts');

  // expect heading to have "Posts"
  await expect(page.getByRole('heading', { name: 'Posts' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make Post' })).toBeVisible();
});

test('messages link', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('link', { name: 'Messages' }).click();

  await expect(page.getByRole('heading', { name: 'Messages' })).toBeVisible();
});

test('login and profile page', async ({page})=> {
  
  await loginWithFixtures(page);

  // switch to posts page to refresh page
  await page.goto('/posts');
  // navigate to personalized profile page
  await page.getByRole('link', { name: 'Profile' }).click();

  // expect profile page to display name
  await expect(page.getByRole('heading', { name: 'Name: usertest' })).toBeVisible();

})

test('usertest chat with Test User', async ({page})=>{
  await loginWithFixtures(page);

  // refresh page by navigating to posts
  await page.goto('/posts')

  // check if usertest already has messages with Test User
  await page.goto('/messages')

  await expect(page.getByRole('link', {name: 'Chat with Test User and usertest'}).first()).toBeVisible();


})
