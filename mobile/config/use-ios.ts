// Must be the first import of wdio.ios.conf.ts: screens pick their locators while they are
// loaded, so the platform has to be known before any of them is imported.
process.env.MOBILE_PLATFORM = 'ios';
