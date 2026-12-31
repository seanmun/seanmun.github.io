'use client';
import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { trackEvent, TrackEvent, getDeviceType, trackModalOpen, trackLinkClick } from '@/lib/track-utils';
import { PrivacyModal } from '@/components/modals/PrivacyModal';
import { X } from "lucide-react";
import { projects } from '@/data/projects';
import { ModernLayout } from './layouts/ModernLayout';
import type { GitStatsSnapshot } from '@/lib/github-stats';

interface PersonalWebsiteProps {
  galleryImages: string[]
  gitStats: GitStatsSnapshot | null
}

import { OrdinalFrameModal } from './modals/OrdinalFrameModal';
import { useAccessibilitySettings } from '../hooks/useAccessibilitySettings';
import { AmberModal } from './modals/AmberModal';
import { HinkieBotModal } from './modals/HinkieBotModal';
import { ResumeModal } from './modals/ResumeModal';
import { CertsModal } from './modals/CertsModal';
import { AIModal } from './modals/AIModal';

import Image from 'next/image';
import { AccessibilityMenu } from './AccessibilityMenu';
import { SmokeBackgroundLazy } from './ui/SmokeBackgroundLazy';

const shuffleArray = (array: string[]) => {
  let currentIndex = array.length, randomIndex;
  while (currentIndex != 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
};

const PersonalWebsite = ({ galleryImages, gitStats }: PersonalWebsiteProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [activeSlide, setActiveSlide] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [cookieId, setCookieId] = useState('');
  const [pageLoadTime] = useState<number>(Date.now());
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [isCertsModalOpen, setIsCertsModalOpen] = useState(false);
  const [isResumeModalOpen, setResumeModalOpen] = useState(false);
  const [isOrdinalFrameModalOpen, setIsOrdinalFrameModalOpen] = useState(false);
  const [isAmberModalOpen, setAmberModalOpen] = useState(false);
  const [isHinkieBotModalOpen, setIsHinkieBotModalOpen] = useState(false);

  // Helper function to update URL
  const updateURL = (section: string | null) => {
    const url = new URL(window.location.href);
    if (section) {
      url.searchParams.set('section', section);
    } else {
      url.searchParams.delete('section');
    }
    router.push(url.pathname + url.search, { scroll: false });
  };

  // Handle URL parameters on page load
  useEffect(() => {
    const section = searchParams.get('section');
    if (section) {
      switch (section) {
        case 'resume':
          setResumeModalOpen(true);
          break;
        case 'skills':
          setIsCertsModalOpen(true);
          break;
        case 'ai':
          setIsAIModalOpen(true);
          break;
        case 'privacy':
          setIsPrivacyModalOpen(true);
          break;
        case 'amber':
          setAmberModalOpen(true);
          break;
        case 'ordinal':
          setIsOrdinalFrameModalOpen(true);
          break;
        default: {
          // Legacy project modal deep links (?section=project-title) now live
          // on dedicated feature pages
          const project = projects.find(
            (p) =>
              p.slug === section ||
              p.title.toLowerCase().replace(/\s+/g, '-') === section
          );
          if (project) {
            router.replace(`/projects/${project.slug}`);
          }
        }
      }
    }
  }, [searchParams, router]);

  // Visitor ID
  useEffect(() => {
    const existingId = localStorage.getItem('visitorId');
    if (existingId) {
      setCookieId(existingId);
    } else {
      const newId = Math.random().toString(36).substring(2);
      localStorage.setItem('visitorId', newId);
      setCookieId(newId);
    }
  }, []);

  const handleImageClick = (imageSrc: string) => {
    setFullscreenImage(imageSrc);
  };

  const closeFullscreen = () => {
    setFullscreenImage(null);
  };

  const { settings } = useAccessibilitySettings();

  // Gallery effect
  useEffect(() => {
    setIsVisible(true);
    setShuffledImages(shuffleArray([...galleryImages]));
    
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % galleryImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [galleryImages, galleryImages.length]);

  useEffect(() => {
    const trackPageview = async () => {
      try {
        const eventData: TrackEvent = {
          cookieId,
          timestamp: new Date(),
          eventType: 'pageview',
          deviceType: getDeviceType(),
          userAgent: navigator.userAgent,
          referrer: document.referrer || 'direct'
        };

        // Geolocation tracking disabled
        // try {
        //   const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        //     navigator.geolocation.getCurrentPosition(resolve, reject, {
        //       timeout: 5000,
        //       maximumAge: 300000
        //     });
        //   });

        //   eventData.geolocation = {
        //     latitude: position.coords.latitude,
        //     longitude: position.coords.longitude
        //   };
        // } catch {
        //   console.log('Geolocation not available or denied');
        // }

        await trackEvent(eventData);
      } catch (err) {
        console.error('Error tracking event:', err);
      }
    };

    if (cookieId) {
      const hasTracked = sessionStorage.getItem('hasTrackedPageview');
      if (!hasTracked) {
        trackPageview();
        sessionStorage.setItem('hasTrackedPageview', 'true');
      }
    }

    // Track time on site when user leaves
    const handleBeforeUnload = async () => {
      if (cookieId) {
        const timeOnSite = Math.floor((Date.now() - pageLoadTime) / 1000); // in seconds

        const eventData: TrackEvent = {
          cookieId,
          timestamp: new Date(),
          eventType: 'pageview',
          deviceType: getDeviceType(),
          userAgent: navigator.userAgent,
          referrer: document.referrer || 'direct',
          timeOnSite
        };

        // Use regular tracking (sendBeacon would need an API endpoint)
        await trackEvent(eventData);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [cookieId, pageLoadTime]);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors" style={{
        backgroundColor: settings.theme === 'amber' ? 'var(--bg-primary)' : ''
      }}>
        {/* Ambient smoke background: GPU fluid sim stirred by the cursor */}
        <SmokeBackgroundLazy />
        <AccessibilityMenu />

        {/* Amber Mode Modal */}
        <AmberModal
          isOpen={isAmberModalOpen}
          onClose={() => {
            setAmberModalOpen(false);
            updateURL(null);
          }}
        />

        <OrdinalFrameModal
          isOpen={isOrdinalFrameModalOpen}
          onClose={() => {
            setIsOrdinalFrameModalOpen(false);
            updateURL(null);
          }}
          settings={settings}
        />

        {/* Resume Modal */}
        <ResumeModal
          isOpen={isResumeModalOpen}
          onClose={() => {
            setResumeModalOpen(false);
            updateURL(null);
          }}
          settings={settings}
        />

        {/* Certifications Modal */}
        <CertsModal
          isOpen={isCertsModalOpen}
          onClose={() => {
            setIsCertsModalOpen(false);
            updateURL(null);
          }}
          settings={settings}
        />

        <HinkieBotModal
          isOpen={isHinkieBotModalOpen}
          onClose={() => {
            setIsHinkieBotModalOpen(false);
            updateURL(null);
          }}
          settings={settings}
        />

        <div className="relative">
          {/* Modern Layout - Default home page */}
          <ModernLayout
            cookieId={cookieId}
            shuffledImages={shuffledImages}
            activeSlide={activeSlide}
            isVisible={isVisible}
            handleImageClick={handleImageClick}
            trackLinkClick={trackLinkClick}
            trackModalOpen={trackModalOpen}
            setResumeModalOpen={setResumeModalOpen}
            setIsCertsModalOpen={setIsCertsModalOpen}
            setIsAIModalOpen={setIsAIModalOpen}
            setIsPrivacyModalOpen={setIsPrivacyModalOpen}
            updateURL={updateURL}
            gitStats={gitStats}
          />
        </div>

        {/* AI Modal */}
        <AIModal 
          isOpen={isAIModalOpen} 
          onClose={() => {
            setIsAIModalOpen(false);
            updateURL(null);
          }} 
          settings={settings} 
        />

        {/* Privacy Modal */}
        <PrivacyModal
          isOpen={isPrivacyModalOpen}
          onClose={() => {
            setIsPrivacyModalOpen(false);
            updateURL(null);
          }}
          theme={settings.theme}
        />

        {/* Fullscreen Image Modal */}
        {fullscreenImage && (
        <div 
        className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 cursor-pointer"
        onClick={closeFullscreen}
        >
        <div className="relative w-full h-full p-4 flex items-center justify-center">
        <div 
        className="relative max-w-[600px] max-h-[80vh]"
        onClick={e => e.stopPropagation()}
        >
        <Image
        src={fullscreenImage}
        alt="Fullscreen view"
        width={600}
        height={600}
        quality={75}
        className="max-w-full max-h-full object-contain"
        />
        </div>
        </div>
        </div>
        )}

    </div>
  );
};

export default PersonalWebsite;