'use client';
// File: src/components/modals/PrivacyModal.tsx
// Purpose: The privacy policy, shared by the home page and the Deck.

import React from 'react';
import { X } from 'lucide-react';

type Props = { isOpen: boolean; onClose: () => void; theme: string };

export function PrivacyModal({ isOpen, onClose, theme }: Props) {
  if (!isOpen) return null;
  return (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className={`max-w-2xl w-full max-h-[80vh] m-4 rounded-lg overflow-hidden
      ${theme === 'amber'
        ? 'bg-amber-50'
        : 'bg-white dark:bg-gray-800'
      }`}>
      <div className={`sticky top-0 flex justify-between items-center p-4 border-b
        ${theme === 'amber'
          ? 'bg-amber-50 border-amber-100'
          : 'bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700'
        }`}>
        <h3 className={`text-xl font-semibold
          ${theme === 'amber'
            ? 'text-amber-900'
            : 'text-gray-900 dark:text-white'
          }`}>
          Privacy Policy
        </h3>
        <button
          onClick={onClose}
          aria-label="Close privacy policy"
          className={`p-2 rounded-full transition-colors
            ${theme === 'amber'
              ? 'hover:bg-amber-100 text-amber-600'
              : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400'
            }`}
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      
      <div className={`p-4 overflow-y-auto max-h-[60vh]
        ${theme === 'amber'
          ? 'bg-amber-50'
          : 'bg-white dark:bg-gray-800'
        }`}>
        <div className={`text-sm space-y-4 ${
          theme === 'amber'
            ? 'text-amber-900'
            : 'text-gray-600 dark:text-gray-300'
        }`}>
          <p>Last updated: September 25, 2026</p>

          <section className="space-y-2">
            <h4 className={`text-lg font-medium
              ${theme === 'amber'
                ? 'text-amber-900'
                : 'text-gray-800 dark:text-gray-200'
              }`}>
              Overview
            </h4>
            <p>
              This privacy policy explains how seanmun.com collects and uses personal information when you visit this website.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className={`text-lg font-medium
              ${theme === 'amber'
                ? 'text-amber-900'
                : 'text-gray-800 dark:text-gray-200'
              }`}>
              Information Collected
            </h4>
            <p>The following information is collected and processed:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Accessibility preferences such as theme and font size (stored on your device, never sent anywhere)</li>
              <li>Pages visited, and which links and buttons are clicked, along with the referring site</li>
              <li>Approximate location — city, region and country — derived from your IP address by the hosting provider. The IP address itself is never stored</li>
              <li>Device type and browser information</li>
              <li>A random identifier stored in your browser, used to recognise repeat visits. It contains no personal information and is not linked to any other data</li>
              <li>Your name, email address and message, if you choose to submit the contact form</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h4 className={`text-lg font-medium
              ${theme === 'amber'
                ? 'text-amber-900'
                : 'text-gray-800 dark:text-gray-200'
              }`}>
              How Your Information Is Used
            </h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>To remember your accessibility preferences</li>
              <li>To analyze website traffic and improve UX</li>
              <li>To respond to inquiries and communication requests</li>
              <li>To maintain and improve website functionality</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h4 className={`text-lg font-medium
              ${theme === 'amber'
                ? 'text-amber-900'
                : 'text-gray-800 dark:text-gray-200'
              }`}>
              Cookies
            </h4>
            <p>
              This site sets no advertising or third-party tracking cookies. Your accessibility preferences and the random visit identifier are kept in your browser&rsquo;s local storage. Analytics are recorded by this site&rsquo;s own server and are never shared with or sold to anyone.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className={`text-lg font-medium
              ${theme === 'amber'
                ? 'text-amber-900'
                : 'text-gray-800 dark:text-gray-200'
              }`}>
              Questions or removal
            </h4>
            <p>
              To ask what has been recorded about your visits, or to have it deleted, use the contact form on this site and it will be handled promptly.
            </p>
          </section>
        </div>
      </div>
    </div>
  </div>
  );
}
