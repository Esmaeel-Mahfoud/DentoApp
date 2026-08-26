import { Redirect } from 'expo-router';
import React from 'react';

export default function NotFoundScreen() {
  console.log('[NotFoundScreen] Intercepted unmatched deep-link or content URI. Redirecting safely to root.');
  return <Redirect href="/" />;
}
