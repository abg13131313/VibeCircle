import React, { useState, useEffect, useRef } from 'react';
import { authDb } from '../src/services/authDatabase';
import { colors } from '../src/styles/colors';
import { generateInstagramImageWithNanoBanana, downloadImageFromUrl } from '../services/nanoBananaService';
import { jobQueue } from '../src/services/jobQueue';
import type { CinematicBrief } from '../types';

interface ContentCalendarProps {
  roadmap: any;
  generatedContent: any;
  onGenerateChannel: (channelId: string, channelType: string, channelData: any) => void;
  strategyId?: string | null;
  brandName?: string;
  brandLogo?: string;
  /** Sprint 3: cinematic briefs keyed by post_id for art-director-quality image generation */
  cinematicBriefs?: Record<string, CinematicBrief>;
  /** Full brand/intake context — used to derive industry-native visual vibe for image generation */
  brandContext?: {
    industry?: string;
    productDescription?: string;
    toneKeywords?: string[];
    visualStylePreference?: string;
    idealCustomer?: string;
    brandValues?: string[];
    brandPromise?: string;
  };
}

interface CalendarEvent {
  id: string;
  channel: string;
  channelIcon: string;
  channelColor: string;
  date: Date;
  weekNumber: number;
  dayOfWeek: string;
  contentType: string;
  topic: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  status: 'not_generated' | 'generated' | 'scheduled' | 'published';
  estimatedTime: string;
  content?: any;
}

export const MasterContentCalendar: React.FC<ContentCalendarProps> = ({
  roadmap,
  generatedContent,
  onGenerateChannel,
  strategyId,
  brandName,
  brandLogo,
  cinematicBriefs,
  brandContext,
}) => {
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [filterChannel, setFilterChannel] = useState<string>('all');
  const [filterWeek, setFilterWeek] = useState<number>(0); // 0 = all weeks
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [showContentModal, setShowContentModal] = useState(false);
  const [loadedContent, setLoadedContent] = useState<any>({});
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0); // Add refresh trigger
  const [briefExpanded, setBriefExpanded] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [publishingEvents, setPublishingEvents] = useState<Set<string>>(new Set());
  const [showRegenerateWarning, setShowRegenerateWarning] = useState(false);
  
  // Load generated content from Supabase
  useEffect(() => {
    const loadContentFromDatabase = async () => {
      if (!strategyId) {
        console.log('⚠️ No strategy ID provided, using in-memory content only');
        return;
      }
      
      setIsLoadingContent(true);
      console.log('💾 Loading generated content from Supabase for strategy:', strategyId);
      
      try {
        const content = await authDb.content.getByStrategy(strategyId);
        console.log('✅ Loaded', content.length, 'content items from database');
        
        // NOTE: One-time cleanup logic removed - use SQL migration instead
        // Run SUPABASE_FIX_PLACEHOLDER_STATUS.sql to fix bad placeholder data
        
        // Transform content array into lookup object by channel_id
        const contentMap: any = {};
        content.forEach((item: any) => {
          // FIX: Derive UI status from content presence (defensive)
          // NEVER trust DB status alone - always verify content exists.
          // Also reject arrays — extractJSON can fall back to returning just the
          // hashtags array when the full LinkedIn JSON fails to parse, which results
          // in a blank modal even though has_content appears true.
          const hasContent = !!(
            item.content &&
            !Array.isArray(item.content) &&
            (
              item.content.caption ||
              item.content.hook ||
              item.content.post_text ||
              item.content.text ||
              item.content.title ||
              Object.keys(item.content).length > 0
            )
          );
          
          const derivedStatus = hasContent ? 'generated' : 'not_generated';
          
          console.log('[TERMINAL] 📦 Processing content item:', {
            channel_id: item.channel_id,
            event_id: item.event_id,
            db_status: item.status,
            derived_status: derivedStatus,
            has_content: hasContent,
            content_preview: item.content ? (item.content.hook || item.content.caption?.substring(0, 50) || 'content exists') : 'null'
          });
          
          contentMap[item.channel_id] = {
            id: item.id, // Store the database ID for updates
            channel_id: item.channel_id,
            event_id: item.event_id,
            channel_type: item.channel_type,
            channel_name: item.channel_name,
            channel_data: item.channel_data,
            content: item.content,
            generated_at: item.generated_at,
            status: derivedStatus // FIX: Use derived status, not DB status
          };
        });
        
        setLoadedContent(contentMap);
        console.log('[TERMINAL] ✅ Content map created with', Object.keys(contentMap).length, 'entries');
        if (Object.keys(contentMap).length > 0) {
          const sampleKey = Object.keys(contentMap)[0];
          console.log('[TERMINAL] 📊 Sample content entry for', sampleKey, ':', {
            has_content: !!contentMap[sampleKey].content,
            status: contentMap[sampleKey].status
          });
        }
      } catch (error) {
        console.error('❌ Failed to load content from database:', error);
      } finally {
        setIsLoadingContent(false);
      }
    };
    
    loadContentFromDatabase();
    
    // Listen for content generation events
    const handleContentGenerated = () => {
      console.log('🔄 Content generated event received, refreshing...');
      setRefreshTrigger(prev => prev + 1);
    };
    
    window.addEventListener('contentGenerated', handleContentGenerated);
    
    return () => {
      window.removeEventListener('contentGenerated', handleContentGenerated);
    };
  }, [strategyId, refreshTrigger]); // Re-run when refreshTrigger changes

  // Merge in-memory generatedContent with database-loaded content
  // This ensures content displays even when Supabase save fails (RLS/auth issues)
  const mergedContent = React.useMemo(() => {
    const merged: any = { ...loadedContent };

    // Overlay in-memory generated content on top of database content
    if (generatedContent && typeof generatedContent === 'object') {
      Object.keys(generatedContent).forEach(key => {
        const item = generatedContent[key];
        if (item && item.channel_id) {
          // FIX: Derive status from content presence (defensive).
          // Reject arrays — malformed LinkedIn content can be stored as just the
          // hashtags array, which has Object.keys().length > 0 but no real fields.
          const hasContent = !!(
            item.content &&
            !Array.isArray(item.content) &&
            (
              item.content.caption ||
              item.content.hook ||
              item.content.post_text ||
              item.content.text ||
              item.content.title ||
              Object.keys(item.content).length > 0
            )
          );
          
          // Use channel_id as the key (matches eventId format used in calendar)
          merged[item.channel_id] = {
            channel_id: item.channel_id,
            channel_type: item.channel_type,
            channel_name: item.channel_name || item.channel_data?.channel_name,
            channel_data: item.channel_data,
            content: item.content,
            generated_at: item.generated_at,
            status: hasContent ? 'generated' : 'not_generated' // FIX: Derive from content
          };
        }
      });
    }

    return merged;
  }, [loadedContent, generatedContent]);

  // Load existing image from DB when modal opens (no auto-generation)
  // Works for Instagram, Twitter/X, LinkedIn, and Blog
  useEffect(() => {
    const loadExistingImage = async () => {
      const imageChannels = ['Instagram', 'Twitter', 'Twitter/X', 'LinkedIn', 'Blog'];
      if (showContentModal && selectedEvent && selectedEvent.content && strategyId && imageChannels.includes(selectedEvent.channel)) {
        try {
          const allContent = await authDb.content.getByStrategy(strategyId);
          const contentRecord = allContent.find((item: any) =>
            item.channel_id === selectedEvent.id ||
            item.event_id === selectedEvent.id
          );
          if (contentRecord?.content?.generated_image_url) {
            setGeneratedImage(contentRecord.content.generated_image_url);
          } else {
            setGeneratedImage(null);
          }
        } catch {
          setGeneratedImage(null);
        }
      } else {
        setGeneratedImage(null);
      }
    };

    loadExistingImage();
  }, [showContentModal, selectedEvent, strategyId]);
  
  // Copy content to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('✅ Content copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy:', err);
      alert('❌ Failed to copy content');
    });
  };

  /**
   * DB-FIRST Instagram Image Generation
   * Always checks database first for existing image, only generates if missing
   * Works for ALL Instagram events regardless of week/day
   */
  const ensureInstagramImage = async (
    strategyId: string, 
    channelId: string, 
    eventId: string,
    content: any
  ): Promise<string | null> => {
    try {
      console.log('[TERMINAL] 🔍 Checking DB for existing Instagram image...');
      console.log('[TERMINAL] 📌 Strategy:', strategyId);
      console.log('[TERMINAL] 📌 Channel:', channelId);
      console.log('[TERMINAL] 📌 Event:', eventId);

      // STEP 1: Fetch latest content from DB
      const allContent = await authDb.content.getByStrategy(strategyId);
      const contentRecord = allContent.find((item: any) => 
        item.channel_id === channelId && 
        item.event_id === eventId
      );

      // STEP 2: Check if image URL already exists
      if (contentRecord?.content?.generated_image_url) {
        console.log('[TERMINAL] ✅ Using existing Instagram image from DB for', eventId);
        console.log('[TERMINAL] 🖼️ Image URL:', contentRecord.content.generated_image_url.substring(0, 100) + '...');
        return contentRecord.content.generated_image_url;
      }

      // STEP 3: No image found - generate new one
      console.log('[TERMINAL] 🧩 No image found in DB, generating for', eventId);
      
      setIsGeneratingImage(true);
      
      // Extract image prompt
      const imagePrompt = content?.visual_concept?.image_generation_prompt?.trim()
        || content?.caption?.trim()
        || '';
      
      if (!imagePrompt) {
        console.log('[TERMINAL] ❌ No image generation prompt available');
        setIsGeneratingImage(false);
        return null;
      }

      // Sprint 3: prefer cinematic brief when available (keyed by post_id or event_id)
      const brief = cinematicBriefs?.[eventId] ?? cinematicBriefs?.[content?.post_id];
      if (brief) {
        console.log('[TERMINAL] 🎬 CinematicBrief found for', eventId, '— using art-director prompt. Mood:', brief.mood_word);
      } else {
        console.log('[TERMINAL] 📊 No CinematicBrief found — falling back to visual_concept prompt');
      }

      console.log('[TERMINAL] 🎨 Using image generation prompt:', imagePrompt.substring(0, 150) + '...');
      console.log('[TERMINAL] 📊 Prompt source:', brief ? 'CinematicBrief (Sprint 3)' : content?.visual_concept?.image_generation_prompt ? 'visual_concept.image_generation_prompt' : 'caption (fallback)');

      // Generate image — pass cinematic brief and brand context for industry-native visuals
      const result = await generateInstagramImageWithNanoBanana(
        content?.visual_concept,
        imagePrompt,
        brandName,
        content,
        brief,
        brandContext
      );

      console.log('[TERMINAL] ✅ Image generated successfully:', result.requestId);

      // Overlay brand logo if available
      let finalImageUrl = result.imageUrl;
      if (brandLogo) {
        try {
          console.log('[TERMINAL] 🎨 Overlaying brand logo...');
          finalImageUrl = await overlayBrandLogo(result.imageUrl, brandLogo);
          console.log('[TERMINAL] ✅ Brand logo overlaid');
        } catch (logoError) {
          console.log('[TERMINAL] ⚠️ Logo overlay failed:', logoError);
        }
      }

      // STEP 4: Persist image URL to DB
      if (contentRecord?.id) {
        try {
          console.log('[TERMINAL] 💾 Saving image URL to DB...');
          
          const updatedContent = {
            ...contentRecord.content,
            generated_image_url: finalImageUrl,
            image_generated_at: new Date().toISOString()
          };

          await authDb.content.update(contentRecord.id, {
            content: updatedContent
          });

          // Update local cache
          if (loadedContent[channelId]) {
            loadedContent[channelId].content = updatedContent;
          }

          console.log('[TERMINAL] ✅ Image URL saved to DB');
        } catch (dbError) {
          console.log('[TERMINAL] ⚠️ Failed to save image URL to DB:', dbError);
        }
      }

      setIsGeneratingImage(false);
      return finalImageUrl;

    } catch (error: any) {
      console.log('[TERMINAL] ❌ Error in ensureInstagramImage:', error?.message);
      setIsGeneratingImage(false);
      return null;
    }
  };

  /**
   * Force-regenerate image for any channel, bypassing DB cache.
   * Deletes/overwrites the existing image in the DB with a freshly generated one.
   * Works for Instagram, Twitter/X, LinkedIn, and Blog.
   */
  const forceRegenerateImage = async (): Promise<void> => {
    if (!strategyId || !selectedEvent) return;
    try {
      setIsGeneratingImage(true);

      const content = selectedEvent.content;
      const channel = selectedEvent.channel;

      // Get image prompt based on channel type, falling back to generic text content
      let imagePrompt = content?.visual_concept?.image_generation_prompt?.trim();
      if (!imagePrompt) {
        if (channel === 'Instagram') {
          imagePrompt = content?.caption?.trim() || '';
        } else if (channel === 'Twitter' || channel === 'Twitter/X') {
          imagePrompt = content?.daily_tweets?.[0]?.tweet_text?.trim()
            || content?.tweet_text?.trim()
            || (content?.tweets as string[])?.[0]?.trim()
            || '';
        } else if (channel === 'LinkedIn') {
          imagePrompt = content?.post_text?.trim() || '';
        } else if (channel === 'Blog') {
          const blogTitle = content?.title || content?.blog_title || '';
          const blogMeta = content?.meta_description || '';
          imagePrompt = blogTitle + (blogMeta ? ' - ' + blogMeta : '');
        }
      }

      if (!imagePrompt) {
        console.log('[TERMINAL] ❌ No image generation prompt available for regeneration');
        setIsGeneratingImage(false);
        return;
      }

      const brief = cinematicBriefs?.[selectedEvent.id] ?? cinematicBriefs?.[content?.post_id];
      console.log('[TERMINAL] 🔄 Force-regenerating image for', channel, selectedEvent.id);

      const result = await generateInstagramImageWithNanoBanana(
        content?.visual_concept,
        imagePrompt,
        brandName,
        content,
        brief,
        brandContext
      );

      let finalImageUrl = result.imageUrl;
      if (brandLogo) {
        try {
          finalImageUrl = await overlayBrandLogo(result.imageUrl, brandLogo);
        } catch (logoError) {
          console.log('[TERMINAL] ⚠️ Logo overlay failed:', logoError);
        }
      }

      // Overwrite image in DB
      const allContent = await authDb.content.getByStrategy(strategyId);
      const contentRecord = allContent.find((item: any) =>
        item.channel_id === selectedEvent.id ||
        item.event_id === selectedEvent.id
      );

      if (contentRecord?.id) {
        const updatedContent = {
          ...contentRecord.content,
          generated_image_url: finalImageUrl,
          image_generated_at: new Date().toISOString()
        };
        await authDb.content.update(contentRecord.id, { content: updatedContent });
        if (loadedContent[selectedEvent.id]) {
          loadedContent[selectedEvent.id].content = updatedContent;
        }
        console.log('[TERMINAL] ✅ New image saved to DB (old image overwritten)');
      }

      setGeneratedImage(finalImageUrl);
    } catch (error: any) {
      console.log('[TERMINAL] ❌ Force-regeneration failed:', error?.message);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Overlay brand logo on image using canvas
  const overlayBrandLogo = (imageUrl: string, logoUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(imageUrl); return; }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const logo = new Image();
        logo.crossOrigin = 'anonymous';
        logo.onload = () => {
          // Place logo in bottom-right corner with padding
          const maxLogoSize = Math.min(img.width, img.height) * 0.12;
          const aspectRatio = logo.width / logo.height;
          let logoW = maxLogoSize;
          let logoH = maxLogoSize / aspectRatio;
          if (logoH > maxLogoSize) { logoH = maxLogoSize; logoW = maxLogoSize * aspectRatio; }
          const padding = img.width * 0.03;
          const x = img.width - logoW - padding;
          const y = img.height - logoH - padding;

          // Draw semi-transparent white background behind logo
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          const bgPad = 6;
          ctx.beginPath();
          ctx.roundRect(x - bgPad, y - bgPad, logoW + bgPad * 2, logoH + bgPad * 2, 8);
          ctx.fill();

          ctx.drawImage(logo, x, y, logoW, logoH);
          resolve(canvas.toDataURL('image/png'));
        };
        logo.onerror = () => {
          console.warn('Could not load brand logo, returning image without logo');
          resolve(imageUrl);
        };
        logo.src = logoUrl;
      };
      img.onerror = () => reject(new Error('Failed to load generated image'));

      // Handle both data URLs and regular URLs
      if (imageUrl.startsWith('data:')) {
        img.src = imageUrl;
      } else {
        img.src = imageUrl;
      }
    });
  };

  // Generate Instagram image with Gemini Image Generation API
  const generateInstagramImageWithAI = async (content: any, autoMode: boolean = false, isRegeneration: boolean = false) => {
    try {
      setIsGeneratingImage(true);
      console.log('[TERMINAL] 🖼️ Starting image generation...');
      
      // FIX: Use structured image_generation_prompt field, NOT caption
      // The AI text generator already creates a dedicated prompt for images
      const imagePrompt = content?.visual_concept?.image_generation_prompt?.trim()
        || content?.caption?.trim()
        || '';
      
      if (!imagePrompt) {
        const errorMsg = 'No image generation prompt available. Please regenerate the post content first.';
        console.error('[TERMINAL] ❌', errorMsg);
        if (!autoMode) alert(errorMsg);
        setIsGeneratingImage(false);
        return;
      }
      
      // Sprint 3: look up cinematic brief for the selected event
      const eventBrief = selectedEvent
        ? (cinematicBriefs?.[selectedEvent.id] ?? cinematicBriefs?.[content?.post_id])
        : undefined;
      if (eventBrief) {
        console.log('[TERMINAL] 🎬 CinematicBrief found — using art-director prompt. Mood:', eventBrief.mood_word);
      }

      console.log('[TERMINAL] 🎨 Using image generation prompt:', imagePrompt.substring(0, 150) + (imagePrompt.length > 150 ? '...' : ''));
      console.log('[TERMINAL] 📊 Prompt source:', eventBrief ? 'CinematicBrief (Sprint 3)' : content?.visual_concept?.image_generation_prompt ? 'visual_concept.image_generation_prompt' : 'caption (fallback)');

      // Pass cinematic brief and brand context for industry-native visuals
      const result = await generateInstagramImageWithNanoBanana(
        content?.visual_concept,
        imagePrompt,
        brandName,
        content,
        eventBrief,
        brandContext
      );

      console.log('[TERMINAL] ✅ Image generated successfully:', result.requestId);

      // Overlay brand logo if available
      let finalImageUrl = result.imageUrl;
      if (brandLogo) {
        try {
          console.log('Overlaying brand logo on image...');
          finalImageUrl = await overlayBrandLogo(result.imageUrl, brandLogo);
          console.log('Brand logo overlaid successfully');
        } catch (logoError) {
          console.warn('Logo overlay failed, using image without logo:', logoError);
        }
      }

      // Store the generated image in state
      setGeneratedImage(finalImageUrl);

      // Save the generated image URL to the database
      if (selectedEvent && strategyId) {
        try {
          console.log('💾 Saving generated image URL to database...');

          // Update the content in the database with the new image URL
          const updatedContent = {
            ...selectedEvent.content,
            generated_image_url: finalImageUrl,
            image_generated_at: new Date().toISOString()
          };

          // Get the database ID from loadedContent using the channel_id
          const contentRecord = loadedContent[selectedEvent.id];
          if (contentRecord && contentRecord.id) {
            await authDb.content.update(contentRecord.id, {
              content: updatedContent
            });

            // Update local state
            contentRecord.content = updatedContent;

            console.log('✅ Image URL saved to database');

            // Show success message if this is a manual regeneration
            if (isRegeneration && !autoMode) {
              alert('✅ New image generated and saved successfully!');
            }
          } else {
            console.warn('⚠️ Content not found in database, image will not be persisted');
          }
        } catch (dbError) {
          console.error('❌ Failed to save image URL to database:', dbError);
        }
      }

      // Download the generated image only if not auto mode
      if (!autoMode) {
        downloadImageFromUrl(finalImageUrl, `instagram-${brandName || 'post'}-${Date.now()}.png`);
      }

      if (!autoMode) {
        alert('Instagram image generated with AI!\n\nProfessional AI-generated image downloaded successfully.\n\nCheck your downloads folder.');
      }

    } catch (error) {
      console.error('Image generation failed:', error);
      if (!autoMode) {
        alert('Failed to generate image.\n\nError: ' + (error instanceof Error ? error.message : 'Unknown error') + '\n\nPlease try again.');
      }
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Publish content immediately
  const handlePublishNow = async (event: CalendarEvent) => {
    const confirmed = window.confirm(
      `Publish this content to ${event.channel} now?\n\n"${event.topic}"`
    );

    if (!confirmed) return;

    setPublishingEvents(prev => new Set(prev).add(event.id));

    // Add to job queue
    jobQueue.addJob('publish_post', {
      postId: event.id,
      channel: event.channel,
      content: event.content,
    }, {
      priority: 'high',
      maxRetries: 3,
    });

    // Simulate API call (in real implementation, this would call the social media API)
    setTimeout(() => {
      setPublishingEvents(prev => {
        const next = new Set(prev);
        next.delete(event.id);
        return next;
      });

      // Update event status to published
      const allEvents = generateCalendarEvents();
      const eventIndex = allEvents.findIndex(e => e.id === event.id);
      if (eventIndex !== -1) {
        allEvents[eventIndex].status = 'published';
      }

      // Show success notification
      alert(`✅ Content published to ${event.channel} successfully!`);
    }, 3000);
  };

  // Generate calendar events from roadmap
  const generateCalendarEvents = (): CalendarEvent[] => {
    const events: CalendarEvent[] = [];
    const today = new Date();
    
    // Helper to add days
    const addDays = (date: Date, days: number) => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    // Get week number
    const getWeekNumber = (date: Date) => {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const daysDiff = Math.floor((date.getTime() - firstDay.getTime()) / (1000 * 60 * 60 * 24));
      return Math.floor(daysDiff / 7) + 1;
    };

    const getDayOfWeek = (date: Date) => {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return days[date.getDay()];
    };

    // Instagram - Daily posts for 4 weeks
    const instagramChannel = roadmap.social_media?.find((ch: any) => 
      ch.channel_name.toLowerCase().includes('instagram')
    );
    if (instagramChannel) {
      for (let day = 0; day < 28; day++) {
        const postDate = addDays(today, day);
        const suggestion = instagramChannel.content_suggestions?.[day % (instagramChannel.content_suggestions?.length || 1)];
        const eventId = `instagram_day_${day + 1}`;
        
        // FIX: Check if content actually exists (not just placeholder)
        // Content is only "generated" if content field is populated AND status is 'generated'
        const dbRow = mergedContent[eventId];
        const hasActualContent = dbRow && dbRow.content != null && dbRow.status === 'generated';
        const contentData = hasActualContent ? dbRow.content : null;
        
        events.push({
          id: eventId,
          channel: 'Instagram',
          channelIcon: '📷',
          channelColor: colors.primary,
          date: postDate,
          weekNumber: getWeekNumber(postDate),
          dayOfWeek: getDayOfWeek(postDate),
          contentType: suggestion?.type || 'Feed Post',
          topic: suggestion?.topic || `Day ${day + 1} Post`,
          description: suggestion?.description || 'Daily Instagram content',
          priority: day < 7 ? 'high' : day < 14 ? 'medium' : 'low',
          status: hasActualContent ? 'generated' : 'not_generated',
          estimatedTime: '30 min',
          content: contentData
        });
      }
    }

    // LinkedIn - 3 posts per week (Mon, Wed, Fri)
    const linkedinChannel = roadmap.social_media?.find((ch: any) => 
      ch.channel_name.toLowerCase().includes('linkedin')
    );
    if (linkedinChannel) {
      const postDays = [1, 3, 5]; // Mon, Wed, Fri
      for (let week = 0; week < 4; week++) {
        postDays.forEach((dayOfWeek, idx) => {
          const postDate = addDays(today, week * 7 + dayOfWeek);
          const suggestion = linkedinChannel.content_suggestions?.[idx];
          const eventId = `linkedin_week${week + 1}_post${idx + 1}`;
          
          // Check if THIS SPECIFIC content exists with a valid post_text field.
          // Reject plain arrays — malformed LinkedIn content stored as a hashtags
          // array would pass !!mergedContent[eventId] but has no post_text.
          const contentEntry = mergedContent[eventId];
          const contentData = (
            contentEntry?.content &&
            !Array.isArray(contentEntry.content) &&
            contentEntry.content.post_text
          ) ? contentEntry.content : null;
          const hasContent = !!contentData;

          events.push({
            id: eventId,
            channel: 'LinkedIn',
            channelIcon: '💼',
            channelColor: colors.primaryDark,
            date: postDate,
            weekNumber: week + 1,
            dayOfWeek: getDayOfWeek(postDate),
            contentType: suggestion?.type || 'Thought Leadership Post',
            topic: suggestion?.topic || 'Professional insight',
            description: suggestion?.description || 'LinkedIn professional content',
            priority: week === 0 ? 'high' : 'medium',
            status: hasContent ? 'generated' : 'not_generated',
            estimatedTime: '45 min',
            content: contentData
          });
        });
      }
    }

    // Twitter - 3 tweets daily (all 28 days)
    const twitterChannel = roadmap.social_media?.find((ch: any) =>
      ch.channel_name.toLowerCase().includes('twitter') || ch.channel_name.toLowerCase().includes('x')
    );
    if (twitterChannel) {
      for (let day = 0; day < 28; day++) {
        const postDate = addDays(today, day);

        const suggestion = twitterChannel.content_suggestions?.[day % (twitterChannel.content_suggestions?.length || 1)];
        const eventId = `twitter_day_${day + 1}`;

        // Check if THIS SPECIFIC content exists (by exact eventId match)
        const hasContent = !!mergedContent[eventId];
        const contentData = mergedContent[eventId]?.content || null;

        events.push({
          id: eventId,
          channel: 'Twitter/X',
          channelIcon: '🐦',
          channelColor: colors.primaryLight,
          date: postDate,
          weekNumber: getWeekNumber(postDate),
          dayOfWeek: getDayOfWeek(postDate),
          contentType: 'Daily Tweets',
          topic: suggestion?.topic || `Daily thought`,
          description: suggestion?.description || '3 daily tweets with wordplay',
          priority: day < 7 ? 'high' : 'low',
          status: hasContent ? 'generated' : 'not_generated',
          estimatedTime: '15 min',
          content: contentData
        });
      }
    }

    // YouTube - Weekly videos
    const youtubeChannel = roadmap.social_media?.find((ch: any) => 
      ch.channel_name.toLowerCase().includes('youtube') && !ch.channel_name.toLowerCase().includes('ads')
    );
    if (youtubeChannel) {
      for (let week = 0; week < 4; week++) {
        const postDate = addDays(today, week * 7 + 2); // Every Tuesday
        const suggestion = youtubeChannel.content_suggestions?.[week];
        const eventId = `youtube_week${week + 1}`;
        
        // Check if THIS SPECIFIC content exists (by exact eventId match)
        const hasContent = !!mergedContent[eventId];
        const contentData = mergedContent[eventId]?.content || null;
        
        events.push({
          id: eventId,
          channel: 'YouTube',
          channelIcon: '▶️',
          channelColor: colors.grayDark,
          date: postDate,
          weekNumber: week + 1,
          dayOfWeek: 'Tuesday',
          contentType: 'Video',
          topic: suggestion?.topic || `Week ${week + 1} Video`,
          description: suggestion?.description || 'YouTube educational content',
          priority: week === 0 ? 'high' : 'medium',
          status: hasContent ? 'generated' : 'not_generated',
          estimatedTime: '4-6 hours',
          content: contentData
        });
      }
    }

    // Blog Posts - Bi-weekly
    const blogChannel = roadmap.owned_media?.find((ch: any) => 
      ch.channel_name.toLowerCase().includes('blog')
    );
    if (blogChannel) {
      for (let post = 0; post < 8; post++) {
        const postDate = addDays(today, post * 3.5); // Every 3.5 days
        const suggestion = blogChannel.content_suggestions?.[post % (blogChannel.content_suggestions?.length || 1)];
        const eventId = `blog_post_${post + 1}`;
        
        // Check if THIS SPECIFIC content exists (by exact eventId match)
        const hasContent = !!mergedContent[eventId];
        const contentData = mergedContent[eventId]?.content || null;
        
        events.push({
          id: eventId,
          channel: 'Blog',
          channelIcon: '📝',
          channelColor: colors.gray,
          date: postDate,
          weekNumber: getWeekNumber(postDate),
          dayOfWeek: getDayOfWeek(postDate),
          contentType: suggestion?.type || 'Blog Post',
          topic: suggestion?.topic || `Blog Article ${post + 1}`,
          description: suggestion?.description || 'SEO-optimized blog content',
          priority: post < 2 ? 'high' : 'medium',
          status: hasContent ? 'generated' : 'not_generated',
          estimatedTime: '2-3 hours',
          content: contentData
        });
      }
    }

    // Email Marketing - Weekly newsletters
    const emailChannel = roadmap.owned_media?.find((ch: any) => 
      ch.channel_name.toLowerCase().includes('email')
    );
    if (emailChannel) {
      for (let week = 0; week < 4; week++) {
        const postDate = addDays(today, week * 7 + 4); // Every Thursday
        const eventId = `email_week${week + 1}`;
        
        // Check if THIS SPECIFIC content exists (by exact eventId match)
        const hasContent = !!mergedContent[eventId];
        const contentData = mergedContent[eventId]?.content || null;
        
        events.push({
          id: eventId,
          channel: 'Email Newsletter',
          channelIcon: '📧',
          channelColor: colors.grayDarker,
          date: postDate,
          weekNumber: week + 1,
          dayOfWeek: 'Thursday',
          contentType: 'Newsletter',
          topic: `Week ${week + 1} Newsletter`,
          description: 'Weekly email to subscribers',
          priority: 'high',
          status: hasContent ? 'generated' : 'not_generated',
          estimatedTime: '1 hour',
          content: contentData
        });
      }
    }

    return events.sort((a, b) => a.date.getTime() - b.date.getTime());
  };

  const allEvents = generateCalendarEvents();
  
  // Filter events
  const filteredEvents = allEvents.filter(event => {
    if (filterChannel !== 'all' && event.channel !== filterChannel) return false;
    if (filterWeek !== 0 && event.weekNumber !== filterWeek) return false;
    return true;
  });

  // Get unique channels
  const channels = Array.from(new Set(allEvents.map(e => e.channel)));
  const weeks = Array.from(new Set(allEvents.map(e => e.weekNumber))).sort();

  // Group by week for calendar view
  const eventsByWeek = weeks.map(weekNum => ({
    week: weekNum,
    events: filteredEvents.filter(e => e.weekNumber === weekNum)
  }));

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return colors.grayDarker;
      case 'medium': return colors.grayDark;
      case 'low': return colors.gray;
      default: return colors.gray;
    }
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published': return colors.grayDarker;
      case 'scheduled': return colors.primaryDark;
      case 'generated': return colors.primary;
      case 'not_generated': return colors.grayLight;
      default: return colors.grayLight;
    }
  };

  const getStatusLabel = (status: string) => {
    switch(status) {
      case 'published': return '✓ Published';
      case 'scheduled': return '📅 Scheduled';
      case 'generated': return '✅ Ready';
      case 'not_generated': return '⏸️ Not Generated';
      default: return status;
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '40px',
        borderRadius: '16px',
        marginBottom: '30px',
        textAlign: 'center'
      }}>
        <h1 style={{ fontSize: '36px', fontWeight: '800', marginBottom: '12px' }}>
          🗓️ Master Content Calendar
        </h1>
        <p style={{ fontSize: '18px', opacity: 0.95, marginBottom: '20px' }}>
          Your complete publishing schedule across all channels • {filteredEvents.length} posts planned
        </p>
        <div style={{ fontSize: '14px', opacity: 0.9 }}>
          <span>📷 {allEvents.filter(e => e.channel === 'Instagram').length} Instagram</span>
          <span style={{ margin: '0 15px' }}>•</span>
          <span>💼 {allEvents.filter(e => e.channel === 'LinkedIn').length} LinkedIn</span>
          <span style={{ margin: '0 15px' }}>•</span>
          <span>🐦 {allEvents.filter(e => e.channel === 'Twitter/X').length} Twitter</span>
          <span style={{ margin: '0 15px' }}>•</span>
          <span>▶️ {allEvents.filter(e => e.channel === 'YouTube').length} YouTube</span>
          <span style={{ margin: '0 15px' }}>•</span>
          <span>📝 {allEvents.filter(e => e.channel === 'Blog').length} Blog</span>
          <span style={{ margin: '0 15px' }}>•</span>
          <span>📧 {allEvents.filter(e => e.channel === 'Email Newsletter').length} Email</span>
        </div>
      </div>

      {/* Filters and Controls */}
      <div style={{
        backgroundColor: 'white',
        padding: '24px',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        marginBottom: '24px',
        display: 'flex',
        gap: '20px',
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        {/* View Mode Toggle */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setViewMode('calendar')}
            style={{
              backgroundColor: viewMode === 'calendar' ? '#667eea' : '#F3F4F6',
              color: viewMode === 'calendar' ? 'white' : '#6B7280',
              padding: '8px 20px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            📅 Calendar View
          </button>
          <button
            onClick={() => setViewMode('list')}
            style={{
              backgroundColor: viewMode === 'list' ? '#667eea' : '#F3F4F6',
              color: viewMode === 'list' ? 'white' : '#6B7280',
              padding: '8px 20px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            📋 List View
          </button>
        </div>

        {/* Channel Filter */}
        <div>
          <label style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', marginBottom: '4px', display: 'block' }}>
            Filter by Channel
          </label>
          <select
            value={filterChannel}
            onChange={(e) => setFilterChannel(e.target.value)}
            style={{
              padding: '8px 16px',
              border: '2px solid #E5E7EB',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              backgroundColor: 'white'
            }}
          >
            <option value="all">All Channels ({allEvents.length})</option>
            {channels.map(channel => (
              <option key={channel} value={channel}>
                {channel} ({allEvents.filter(e => e.channel === channel).length})
              </option>
            ))}
          </select>
        </div>

        {/* Week Filter */}
        <div>
          <label style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', marginBottom: '4px', display: 'block' }}>
            Filter by Week
          </label>
          <select
            value={filterWeek}
            onChange={(e) => setFilterWeek(Number(e.target.value))}
            style={{
              padding: '8px 16px',
              border: '2px solid #E5E7EB',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              backgroundColor: 'white'
            }}
          >
            <option value={0}>All Weeks</option>
            {weeks.map(week => (
              <option key={week} value={week}>Week {week}</option>
            ))}
          </select>
        </div>

        {/* Stats */}
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>
            Generated: {filteredEvents.filter(e => e.status === 'generated').length} / {filteredEvents.length}
          </div>
          <div style={{
            height: '8px',
            width: '150px',
            backgroundColor: '#E5E7EB',
            borderRadius: '4px',
            overflow: 'hidden'
          }}>
            <div style={{
              height: '100%',
              width: `${(filteredEvents.filter(e => e.status === 'generated').length / filteredEvents.length) * 100}%`,
              backgroundColor: '#10B981',
              transition: 'width 0.3s'
            }} />
          </div>
        </div>
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div>
          {eventsByWeek.map(({ week, events }) => (
            <div key={week} style={{ marginBottom: '32px' }}>
              <h2 style={{
                fontSize: '22px',
                fontWeight: '700',
                color: '#1F2937',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <span style={{
                  backgroundColor: '#667eea',
                  color: 'white',
                  padding: '6px 16px',
                  borderRadius: '8px',
                  fontSize: '16px'
                }}>
                  Week {week}
                </span>
                <span style={{ fontSize: '16px', color: '#6B7280', fontWeight: '500' }}>
                  {events.length} posts
                </span>
              </h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '16px'
              }}>
                {events.map(event => (
                  <div
                    key={event.id}
                    style={{
                      backgroundColor: 'white',
                      border: `3px solid ${event.channelColor}`,
                      borderRadius: '12px',
                      padding: '16px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                    }}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '24px' }}>{event.channelIcon}</span>
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: '700', color: event.channelColor }}>
                            {event.channel}
                          </div>
                          <div style={{ fontSize: '12px', color: '#6B7280' }}>
                            {event.dayOfWeek}, {event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          backgroundColor: `${getStatusColor(event.status)}20`,
                          color: getStatusColor(event.status),
                          padding: '4px 8px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}
                      >
                        {getStatusLabel(event.status)}
                      </span>
                    </div>

                    {/* Content Type */}
                    <div style={{
                      display: 'inline-block',
                      backgroundColor: '#F3F4F6',
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#4B5563',
                      marginBottom: '8px'
                    }}>
                      {event.contentType}
                    </div>

                    {/* Topic */}
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#1F2937',
                      marginBottom: '8px',
                      lineHeight: '1.4'
                    }}>
                      {event.topic}
                    </h3>

                    {/* Description or Generated Content Preview */}
                    {event.status === 'generated' && event.content ? (
                      <div>
                        {/* Show preview of generated content */}
                        <div style={{
                          backgroundColor: '#F0FDF4',
                          border: '2px solid #10B981',
                          borderRadius: '8px',
                          padding: '12px',
                          marginBottom: '12px'
                        }}>
                          <div style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#10B981',
                            marginBottom: '6px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                          }}>
                            ✅ Generated Content Preview
                          </div>
                          <p style={{
                            fontSize: '13px',
                            color: '#1F2937',
                            lineHeight: '1.5',
                            margin: 0,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {event.content.hook || event.content.caption?.substring(0, 120) || event.content.title || 'Content generated'}
                            {(event.content.caption?.length > 120 || event.content.hook) && '...'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        {/* Placeholder state - Not generated yet */}
                        <div style={{
                          backgroundColor: '#FEF3C7',
                          border: '2px dashed #F59E0B',
                          borderRadius: '8px',
                          padding: '12px',
                          marginBottom: '12px'
                        }}>
                          <div style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#D97706',
                            marginBottom: '6px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                          }}>
                            ⏳ Not Generated Yet
                          </div>
                          <p style={{
                            fontSize: '13px',
                            color: '#92400E',
                            lineHeight: '1.5',
                            margin: 0
                          }}>
                            {event.description || 'Click Generate below to create AI-powered content for this post'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Footer */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '12px',
                      borderTop: '1px solid #E5E7EB'
                    }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: getPriorityColor(event.priority)
                          }}
                        />
                        <span style={{ fontSize: '12px', color: '#6B7280' }}>
                          ⏱️ {event.estimatedTime}
                        </span>
                      </div>

                      {event.status === 'not_generated' && (
                        <button
                          onClick={() => {
                            console.log('🚀 Generate button clicked for:', event.id, event.channel);
                            
                            // Improved channel matching - handle Twitter/X, LinkedIn, etc.
                            const channelLower = event.channel.toLowerCase();
                            const channelData = roadmap.social_media?.find((ch: any) => {
                              const chName = ch.channel_name.toLowerCase();
                              // Match Twitter/X with either twitter or x
                              if (channelLower.includes('twitter') || channelLower.includes('x')) {
                                return chName.includes('twitter') || chName.includes('x');
                              }
                              // Standard matching for other channels
                              return chName.includes(channelLower.split('/')[0]);
                            }) || roadmap.owned_media?.find((ch: any) => {
                              const chName = ch.channel_name.toLowerCase();
                              return chName.includes(channelLower.split('/')[0]);
                            });
                            
                            console.log('📊 Channel data found:', !!channelData);
                            if (channelData) {
                              console.log('✅ Calling onGenerateChannel with channel:', channelData.channel_name);
                              onGenerateChannel(event.id, event.channel, channelData);
                            } else {
                              console.error('❌ No channel data found for:', event.channel);
                              console.log('🔍 Available social_media channels:', roadmap.social_media?.map((ch: any) => ch.channel_name));
                              console.log('🔍 Available owned_media channels:', roadmap.owned_media?.map((ch: any) => ch.channel_name));
                              alert('Channel data not found in roadmap. Cannot generate content.');
                            }
                          }}
                          style={{
                            backgroundColor: event.channelColor,
                            color: 'white',
                            padding: '6px 12px',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          🚀 Generate
                        </button>
                      )}

                      {event.status === 'generated' && (
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => {
                              setSelectedEvent(event);
                              setShowContentModal(true);
                            }}
                            style={{
                              backgroundColor: '#10B981',
                              color: 'white',
                              padding: '6px 12px',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            👁️ View Content
                          </button>
                          <button
                            onClick={() => handlePublishNow(event)}
                            disabled={publishingEvents.has(event.id)}
                            style={{
                              backgroundColor: publishingEvents.has(event.id) ? '#9CA3AF' : '#6366F1',
                              color: 'white',
                              padding: '6px 12px',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: publishingEvents.has(event.id) ? 'not-allowed' : 'pointer',
                              opacity: publishingEvents.has(event.id) ? 0.6 : 1
                            }}
                          >
                            {publishingEvents.has(event.id) ? '⏳ Publishing...' : '🚀 Publish Now'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>DATE</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>CHANNEL</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>TYPE</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>TOPIC</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>STATUS</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>TIME</th>
                <th style={{ padding: '16px', textAlign: 'center', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map(event => (
                <tr key={event.id} style={{ borderBottom: '1px solid #E5E7EB' }}>
                  <td style={{ padding: '16px', fontSize: '13px', color: '#4B5563' }}>
                    <div style={{ fontWeight: '600' }}>{event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                    <div style={{ fontSize: '12px', color: '#9CA3AF' }}>{event.dayOfWeek}</div>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '20px' }}>{event.channelIcon}</span>
                      <span style={{ fontSize: '14px', fontWeight: '600', color: event.channelColor }}>
                        {event.channel}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '16px', fontSize: '13px', color: '#6B7280' }}>{event.contentType}</td>
                  <td style={{ padding: '16px', fontSize: '14px', fontWeight: '500', color: '#1F2937' }}>{event.topic}</td>
                  <td style={{ padding: '16px' }}>
                    <span
                      style={{
                        backgroundColor: `${getStatusColor(event.status)}20`,
                        color: getStatusColor(event.status),
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '600',
                        display: 'inline-block'
                      }}
                    >
                      {getStatusLabel(event.status)}
                    </span>
                  </td>
                  <td style={{ padding: '16px', fontSize: '13px', color: '#6B7280' }}>{event.estimatedTime}</td>
                  <td style={{ padding: '16px', textAlign: 'center' }}>
                    {event.status === 'not_generated' && (
                      <button
                        onClick={() => {
                          // Improved channel matching - handle Twitter/X, LinkedIn, etc.
                          const channelLower = event.channel.toLowerCase();
                          const channelData = roadmap.social_media?.find((ch: any) => {
                            const chName = ch.channel_name.toLowerCase();
                            if (channelLower.includes('twitter') || channelLower.includes('x')) {
                              return chName.includes('twitter') || chName.includes('x');
                            }
                            return chName.includes(channelLower.split('/')[0]);
                          }) || roadmap.owned_media?.find((ch: any) => {
                            const chName = ch.channel_name.toLowerCase();
                            return chName.includes(channelLower.split('/')[0]);
                          });
                          
                          if (channelData) {
                            onGenerateChannel(event.id, event.channel, channelData);
                          } else {
                            alert('Channel data not found in roadmap.');
                          }
                        }}
                        style={{
                          backgroundColor: event.channelColor,
                          color: 'white',
                          padding: '6px 16px',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '13px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        🚀 Generate
                      </button>
                    )}
                    {event.status === 'generated' && (
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => {
                            setSelectedEvent(event);
                            setShowContentModal(true);
                          }}
                          style={{
                            backgroundColor: '#10B981',
                            color: 'white',
                            padding: '6px 16px',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          👁️ View Content
                        </button>
                        <button
                          onClick={() => handlePublishNow(event)}
                          disabled={publishingEvents.has(event.id)}
                          style={{
                            backgroundColor: publishingEvents.has(event.id) ? '#9CA3AF' : '#6366F1',
                            color: 'white',
                            padding: '6px 16px',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: publishingEvents.has(event.id) ? 'not-allowed' : 'pointer',
                            opacity: publishingEvents.has(event.id) ? 0.6 : 1
                          }}
                        >
                          {publishingEvents.has(event.id) ? '⏳ Publishing...' : '🚀 Publish Now'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {/* Regenerate Image Warning Dialog */}
      {showRegenerateWarning && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '12px',
            padding: '32px',
            maxWidth: '460px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: '0 0 12px 0' }}>
              Replace Current Image?
            </h2>
            <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: '1.6', margin: '0 0 8px 0' }}>
              A new image will be generated using AI. Your current image will be{' '}
              <strong style={{ color: '#DC2626' }}>permanently deleted</strong> and cannot be recovered.
            </p>
            <p style={{ fontSize: '13px', color: '#9CA3AF', margin: '0 0 28px 0' }}>
              Are you sure you want to continue?
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setShowRegenerateWarning(false)}
                style={{
                  padding: '10px 24px',
                  border: '2px solid #E5E7EB',
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowRegenerateWarning(false);
                  forceRegenerateImage();
                }}
                style={{
                  padding: '10px 24px',
                  border: 'none',
                  borderRadius: '8px',
                  backgroundColor: '#DC2626',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Yes, Generate New Image
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content View Modal */}
      {showContentModal && selectedEvent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            maxWidth: '800px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '24px',
              borderBottom: '2px solid #E5E7EB',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: `linear-gradient(135deg, ${selectedEvent.channelColor}20, ${selectedEvent.channelColor}05)`
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '24px' }}>{selectedEvent.channelIcon}</span>
                  <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#1F2937', margin: 0 }}>
                    {selectedEvent.topic}
                  </h2>
                </div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{
                    backgroundColor: `${selectedEvent.channelColor}`,
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    {selectedEvent.channel}
                  </span>
                  <span style={{
                    backgroundColor: '#F3F4F6',
                    color: '#4B5563',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    {selectedEvent.contentType}
                  </span>
                  <span style={{ fontSize: '13px', color: '#6B7280' }}>
                    {selectedEvent.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowContentModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#9CA3AF',
                  padding: '8px',
                  lineHeight: 1
                }}
              >
                ×
              </button>
            </div>
            
            {/* Modal Body */}
            <div style={{ padding: '24px' }}>
              {selectedEvent.content ? (
                <div>
                  {/* INSTAGRAM */}
                  {selectedEvent.channel === 'Instagram' && (
                    <div>
                      {/* Image Preview Section */}
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🖼️ Instagram Image</h3>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {generatedImage && (
                              <button
                                onClick={() => downloadImageFromUrl(generatedImage, `instagram-${brandName || 'post'}-${Date.now()}.png`)}
                                style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                              >
                                📥 Download Image
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (generatedImage) {
                                  setShowRegenerateWarning(true);
                                } else {
                                  forceRegenerateImage();
                                }
                              }}
                              disabled={isGeneratingImage}
                              style={{
                                backgroundColor: isGeneratingImage ? colors.gray : colors.primaryDark,
                                color: 'white',
                                padding: '8px 16px',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: isGeneratingImage ? 'not-allowed' : 'pointer',
                                opacity: isGeneratingImage ? 0.6 : 1
                              }}
                            >
                              {isGeneratingImage ? '⏳ Generating...' : generatedImage ? '🔄 Generate New Image' : '🎨 Generate Image'}
                            </button>
                          </div>
                        </div>
                        
                        {/* Image Display */}
                        {isGeneratingImage ? (
                          <div style={{ 
                            backgroundColor: '#F9FAFB', 
                            padding: '40px', 
                            borderRadius: '8px', 
                            border: '2px dashed #E5E7EB',
                            textAlign: 'center'
                          }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px', animation: 'pulse 2s ease-in-out infinite' }}>⏳</div>
                            <p style={{ fontSize: '16px', fontWeight: '600', color: colors.primaryDark, margin: '0 0 8px 0' }}>Generating your stunning Instagram visual...</p>
                            <p style={{ fontSize: '13px', color: colors.gray, margin: 0 }}>Using Gemini Imagen AI to create a professional 1080x1080 post</p>
                          </div>
                        ) : generatedImage ? (
                          <div style={{ 
                            backgroundColor: '#000', 
                            padding: '8px', 
                            borderRadius: '8px', 
                            border: '3px solid ' + colors.primary
                          }}>
                            <img 
                              src={generatedImage} 
                              alt="Generated Instagram Post" 
                              style={{ 
                                width: '100%', 
                                height: 'auto', 
                                borderRadius: '4px',
                                display: 'block'
                              }} 
                            />
                            <div style={{ 
                              marginTop: '8px', 
                              padding: '8px', 
                              backgroundColor: colors.primaryLight + '20', 
                              borderRadius: '4px',
                              textAlign: 'center'
                            }}>
                              <p style={{ fontSize: '12px', color: colors.primaryDark, fontWeight: '600', margin: 0 }}>
                                ✅ 1080x1080 Instagram-ready visual generated with Gemini Imagen
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div style={{ 
                            backgroundColor: '#F9FAFB', 
                            padding: '16px', 
                            borderRadius: '8px', 
                            border: '2px dashed #E5E7EB',
                            textAlign: 'center'
                          }}>
                            <div style={{ fontSize: '48px', marginBottom: '8px' }}>🎨</div>
                            <p style={{ fontSize: '14px', color: colors.gray, margin: '0 0 8px 0' }}>No image generated yet</p>
                            <p style={{ fontSize: '12px', color: '#9CA3AF', margin: 0 }}>Click "Generate Image" to create a visual for this post</p>
                          </div>
                        )}
                      </div>

                      {/* Caption Section */}
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>📝 Caption (Ready to Post)</h3>
                          <button
                            onClick={() => copyToClipboard(selectedEvent.content.caption + '\n\n' + (selectedEvent.content.hashtags?.map((t: string) => '#' + t).join(' ') || ''))}
                            style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            📋 Copy Full Post
                          </button>
                        </div>
                        <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.7', color: '#1F2937', whiteSpace: 'pre-wrap', fontFamily: 'system-ui', border: '2px solid #E5E7EB' }}>
                          {selectedEvent.content.caption}
                          {selectedEvent.content.hashtags && (
                            <div style={{ marginTop: '16px', color: colors.primary, fontWeight: '500' }}>
                              {selectedEvent.content.hashtags.map((tag: string) => '#' + tag).join(' ')}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Visual Design Specifications */}
                      {selectedEvent.content.visual_concept && (
                        <div style={{ marginBottom: '24px' }}>
                          <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#374151', marginBottom: '16px', borderBottom: '2px solid ' + colors.primary, paddingBottom: '8px' }}>🎨 Professional Visual Design Specifications</h3>
                          
                          {/* Layout & Style */}
                          <div style={{ marginBottom: '20px', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                            <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '8px' }}>🖼️ Layout Style</h4>
                            <p style={{ fontSize: '15px', color: '#1F2937', margin: 0, textTransform: 'capitalize' }}>{selectedEvent.content.visual_concept.layout_style?.replace(/_/g, ' ')}</p>
                          </div>

                          {/* Color Palette */}
                          <div style={{ marginBottom: '20px', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                            <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '12px' }}>🎨 Color Palette</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '12px' }}>
                              {selectedEvent.content.visual_concept.color_palette && Object.entries(selectedEvent.content.visual_concept.color_palette)
                                .filter(([key]) => key !== 'rationale')
                                .map(([name, color]: [string, any]) => (
                                  <div key={name} style={{ textAlign: 'center' }}>
                                    <div style={{ 
                                      width: '60px', 
                                      height: '60px', 
                                      backgroundColor: color, 
                                      borderRadius: '8px', 
                                      margin: '0 auto 6px',
                                      border: '2px solid #E5E7EB',
                                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                    }} />
                                    <div style={{ fontSize: '11px', fontWeight: '600', color: colors.gray, textTransform: 'capitalize' }}>{name}</div>
                                    <div style={{ fontSize: '10px', color: colors.grayLight, fontFamily: 'monospace' }}>{color}</div>
                                  </div>
                                ))}
                            </div>
                            <p style={{ fontSize: '13px', color: colors.gray, fontStyle: 'italic', margin: 0 }}>
                              {selectedEvent.content.visual_concept.color_palette?.rationale}
                            </p>
                          </div>

                          {/* Typography */}
                          <div style={{ marginBottom: '20px', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                            <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '12px' }}>🔤 Typography</h4>
                            <div style={{ marginBottom: '12px' }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: colors.grayDark }}>Headline:</div>
                              <div style={{ fontSize: '14px', color: '#1F2937' }}>
                                {selectedEvent.content.visual_concept.typography?.headline_font} - {selectedEvent.content.visual_concept.typography?.headline_style}
                              </div>
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: colors.grayDark }}>Body:</div>
                              <div style={{ fontSize: '14px', color: '#1F2937' }}>
                                {selectedEvent.content.visual_concept.typography?.body_font} - {selectedEvent.content.visual_concept.typography?.body_style}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: colors.grayDark }}>Hierarchy:</div>
                              <div style={{ fontSize: '13px', color: colors.gray, fontStyle: 'italic' }}>
                                {selectedEvent.content.visual_concept.typography?.hierarchy}
                              </div>
                            </div>
                          </div>

                          {/* Visual Elements */}
                          {selectedEvent.content.visual_concept.visual_elements && selectedEvent.content.visual_concept.visual_elements.length > 0 && (
                            <div style={{ marginBottom: '20px', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                              <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '12px' }}>✨ Visual Elements</h4>
                              {selectedEvent.content.visual_concept.visual_elements.map((element: any, idx: number) => (
                                <div key={idx} style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: idx < selectedEvent.content.visual_concept.visual_elements.length - 1 ? '1px solid #E5E7EB' : 'none' }}>
                                  <div style={{ fontSize: '13px', fontWeight: '600', color: colors.primary, textTransform: 'capitalize' }}>
                                    {element.type?.replace(/_/g, ' ')}
                                  </div>
                                  <div style={{ fontSize: '13px', color: '#1F2937', marginTop: '4px' }}>{element.description}</div>
                                  <div style={{ fontSize: '12px', color: colors.gray, marginTop: '4px' }}>
                                    <strong>Placement:</strong> {element.placement}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Imagery Style */}
                          {selectedEvent.content.visual_concept.imagery && (
                            <div style={{ marginBottom: '20px', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                              <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '12px' }}>📸 Imagery & Mood</h4>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '8px' }}>
                                <div>
                                  <div style={{ fontSize: '12px', fontWeight: '600', color: colors.grayDark }}>Style:</div>
                                  <div style={{ fontSize: '13px', color: '#1F2937', textTransform: 'capitalize' }}>{selectedEvent.content.visual_concept.imagery.style?.replace(/_/g, ' ')}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '12px', fontWeight: '600', color: colors.grayDark }}>Mood:</div>
                                  <div style={{ fontSize: '13px', color: '#1F2937' }}>{selectedEvent.content.visual_concept.imagery.mood}</div>
                                </div>
                              </div>
                              <div style={{ marginBottom: '8px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: colors.grayDark }}>Subject:</div>
                                <div style={{ fontSize: '13px', color: '#1F2937' }}>{selectedEvent.content.visual_concept.imagery.subject}</div>
                              </div>
                              <div style={{ marginBottom: '8px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: colors.grayDark }}>Treatment:</div>
                                <div style={{ fontSize: '13px', color: '#1F2937' }}>{selectedEvent.content.visual_concept.imagery.treatment}</div>
                              </div>
                            </div>
                          )}

                          {/* Design Trends */}
                          {selectedEvent.content.visual_concept.trend_application && (
                            <div style={{ marginBottom: '20px', backgroundColor: 'white', padding: '16px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                              <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '12px' }}>🔥 2025/2026 Design Trends Applied</h4>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                                {selectedEvent.content.visual_concept.trend_application.current_trends?.map((trend: string, idx: number) => (
                                  <span key={idx} style={{
                                    backgroundColor: colors.primaryLight + '20',
                                    color: colors.primaryDark,
                                    padding: '6px 12px',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    textTransform: 'capitalize'
                                  }}>
                                    {trend.replace(/_/g, ' ')}
                                  </span>
                                ))}
                              </div>
                              <p style={{ fontSize: '13px', color: colors.gray, margin: 0 }}>
                                {selectedEvent.content.visual_concept.trend_application.how_applied}
                              </p>
                            </div>
                          )}

                          {/* AI Image Generation Prompt */}
                          {selectedEvent.content.visual_concept.image_generation_prompt && (
                            <div style={{ marginBottom: '20px', backgroundColor: colors.bgLight, padding: '16px', borderRadius: '8px', border: '2px dashed ' + colors.primary }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, margin: 0 }}>🤖 AI Image Generation Prompt</h4>
                                <button
                                  onClick={() => copyToClipboard(selectedEvent.content.visual_concept.image_generation_prompt)}
                                  style={{ backgroundColor: colors.primaryDark, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}
                                >
                                  Copy Prompt
                                </button>
                              </div>
                              <p style={{ fontSize: '13px', color: '#1F2937', margin: 0, lineHeight: '1.6' }}>
                                {selectedEvent.content.visual_concept.image_generation_prompt}
                              </p>
                              <p style={{ fontSize: '11px', color: colors.gray, marginTop: '8px', marginBottom: 0 }}>
                                💡 Use this prompt with DALL-E, Midjourney, or Stable Diffusion to generate the visual
                              </p>
                            </div>
                          )}

                          {/* Industry Alignment */}
                          {selectedEvent.content.visual_concept.industry_alignment && (
                            <div style={{ backgroundColor: colors.primary + '10', padding: '16px', borderRadius: '8px', border: '1px solid ' + colors.primary }}>
                              <h4 style={{ fontSize: '14px', fontWeight: '700', color: colors.primaryDark, marginBottom: '12px' }}>🎯 Industry Alignment & Differentiation</h4>
                              <div style={{ marginBottom: '10px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: colors.grayDark }}>Visual Cues:</div>
                                <div style={{ fontSize: '13px', color: '#1F2937' }}>{selectedEvent.content.visual_concept.industry_alignment.visual_cues}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: colors.grayDark }}>Competitive Edge:</div>
                                <div style={{ fontSize: '13px', color: '#1F2937' }}>{selectedEvent.content.visual_concept.industry_alignment.competitor_differentiation}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Sprint 3: Image Art Director's CinematicBrief panel */}
                      {(() => {
                        const brief = cinematicBriefs?.[selectedEvent.id] ?? cinematicBriefs?.[selectedEvent.content?.post_id];
                        if (!brief) return null;
                        return (
                          <div style={{ border: '2px solid #6366F1', borderRadius: '16px', overflow: 'hidden', marginTop: '24px' }}>
                            <button
                              onClick={() => setBriefExpanded(prev => !prev)}
                              style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', border: 'none', cursor: 'pointer', color: 'white' }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '18px' }}>🎬</span>
                                <span style={{ fontWeight: 700, fontSize: '15px' }}>Image Art Director's Brief</span>
                                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '2px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}>
                                  {brief.mood_word}
                                </span>
                              </div>
                              <span style={{ fontSize: '18px', transition: 'transform 0.2s', transform: briefExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>▾</span>
                            </button>
                            {briefExpanded && (
                              <div style={{ padding: '20px', background: '#FAFAFA', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {/* Mood & Story */}
                                <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Mood & Story</div>
                                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#1F2937', marginBottom: '4px' }}>{brief.mood_sentence}</div>
                                  <div style={{ fontSize: '13px', color: '#6B7280', fontStyle: 'italic' }}>{brief.story_the_image_tells}</div>
                                </div>
                                {/* Technical */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                  <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>Composition</div>
                                    <div style={{ fontSize: '13px', color: '#1F2937' }}>{brief.composition_rule}</div>
                                  </div>
                                  <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>Lighting</div>
                                    <div style={{ fontSize: '13px', color: '#1F2937' }}>{brief.lighting_setup}</div>
                                  </div>
                                  <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>Reference</div>
                                    <div style={{ fontSize: '13px', color: '#1F2937' }}>{brief.photographer_reference}</div>
                                  </div>
                                  <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>Platform</div>
                                    <div style={{ fontSize: '13px', color: '#1F2937' }}>{brief.platform_spec?.platform?.replace(/_/g, ' ')} · {brief.platform_spec?.dimensions}</div>
                                  </div>
                                </div>
                                {/* Colour palette */}
                                <div style={{ background: 'white', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px' }}>Colour Palette</div>
                                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                    {(['primary','secondary','accent','background'] as const).map(role => (
                                      brief.color_palette?.[role] ? (
                                        <div key={role} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: brief.color_palette[role], border: '1px solid rgba(0,0,0,0.1)', flexShrink: 0 }} />
                                          <div>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#374151', textTransform: 'capitalize' }}>{role}</div>
                                            <div style={{ fontSize: '11px', color: '#6B7280', fontFamily: 'monospace' }}>{brief.color_palette[role]}</div>
                                          </div>
                                        </div>
                                      ) : null
                                    ))}
                                  </div>
                                </div>
                                {/* Generation prompt */}
                                <div style={{ background: '#1E1B4B', borderRadius: '12px', padding: '16px' }}>
                                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#A5B4FC', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Generation Prompt (copy to any AI image tool)</div>
                                  <div style={{ fontSize: '12px', color: '#E0E7FF', lineHeight: 1.7, fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>{brief.image_generation_prompt}</div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* LINKEDIN */}
                  {selectedEvent.channel === 'LinkedIn' && (
                    <div>
                      {/* Image Section */}
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🖼️ Post Image</h3>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {generatedImage && (
                              <button
                                onClick={() => downloadImageFromUrl(generatedImage, `linkedin-${brandName || 'post'}-${Date.now()}.png`)}
                                style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                              >
                                📥 Download Image
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (generatedImage) {
                                  setShowRegenerateWarning(true);
                                } else {
                                  forceRegenerateImage();
                                }
                              }}
                              disabled={isGeneratingImage}
                              style={{
                                backgroundColor: isGeneratingImage ? colors.gray : colors.primaryDark,
                                color: 'white',
                                padding: '8px 16px',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: isGeneratingImage ? 'not-allowed' : 'pointer',
                                opacity: isGeneratingImage ? 0.6 : 1
                              }}
                            >
                              {isGeneratingImage ? '⏳ Generating...' : generatedImage ? '🔄 Generate New Image' : '🎨 Generate Image'}
                            </button>
                          </div>
                        </div>
                        {isGeneratingImage ? (
                          <div style={{ backgroundColor: '#F9FAFB', padding: '40px', borderRadius: '8px', border: '2px dashed #E5E7EB', textAlign: 'center' }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
                            <p style={{ fontSize: '16px', fontWeight: '600', color: colors.primaryDark, margin: '0 0 8px 0' }}>Generating your visual...</p>
                            <p style={{ fontSize: '13px', color: colors.gray, margin: 0 }}>Using Gemini Imagen AI to create a professional visual</p>
                          </div>
                        ) : generatedImage ? (
                          <div style={{ backgroundColor: '#000', padding: '8px', borderRadius: '8px', border: '3px solid ' + colors.primary }}>
                            <img src={generatedImage} alt="Generated LinkedIn Post" style={{ width: '100%', height: 'auto', borderRadius: '4px', display: 'block' }} />
                            <div style={{ marginTop: '8px', padding: '8px', backgroundColor: colors.primaryLight + '20', borderRadius: '4px', textAlign: 'center' }}>
                              <p style={{ fontSize: '12px', color: colors.primaryDark, fontWeight: '600', margin: 0 }}>✅ Visual generated with Gemini Imagen</p>
                            </div>
                          </div>
                        ) : (
                          <div style={{ backgroundColor: '#F9FAFB', padding: '32px', borderRadius: '8px', border: '2px dashed #E5E7EB', textAlign: 'center' }}>
                            <div style={{ fontSize: '48px', marginBottom: '8px' }}>🎨</div>
                            <p style={{ fontSize: '14px', color: colors.gray, margin: '0 0 8px 0' }}>No image generated yet</p>
                            <p style={{ fontSize: '12px', color: '#9CA3AF', margin: 0 }}>Click "Generate Image" to create a visual for this post</p>
                          </div>
                        )}
                      </div>

                      {selectedEvent.content?.post_text ? (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>💼 LinkedIn Post (Ready to Post)</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.post_text + (selectedEvent.content.hashtags ? '\n\n' + selectedEvent.content.hashtags.map((t: string) => '#' + t).join(' ') : ''))}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy Full Post
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.7', color: '#1F2937', whiteSpace: 'pre-wrap', fontFamily: 'system-ui', border: '2px solid #E5E7EB' }}>
                            {selectedEvent.content.post_text}
                            {selectedEvent.content.hashtags && Array.isArray(selectedEvent.content.hashtags) && (
                              <div style={{ marginTop: '16px', color: colors.primary, fontWeight: '500' }}>
                                {selectedEvent.content.hashtags.map((tag: string) => '#' + tag).join(' ')}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div style={{ padding: '32px', textAlign: 'center', backgroundColor: '#FEF3C7', borderRadius: '8px', border: '2px solid #F59E0B' }}>
                          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚠️</div>
                          <p style={{ fontSize: '16px', fontWeight: '700', color: '#92400E', margin: '0 0 8px 0' }}>Content saved incorrectly</p>
                          <p style={{ fontSize: '14px', color: '#78350F', margin: '0 0 16px 0' }}>
                            The post text could not be retrieved — this is caused by a JSON parsing issue during generation. Please close this modal and click <strong>Generate</strong> again to recreate this post.
                          </p>
                          <button
                            onClick={() => setShowContentModal(false)}
                            style={{ backgroundColor: '#F59E0B', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            Close & Regenerate
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TWITTER/X */}
                  {(selectedEvent.channel === 'Twitter/X' || selectedEvent.channel === 'Twitter') && (
                    <div>
                      {/* Image Section */}
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🖼️ Post Image</h3>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {generatedImage && (
                              <button
                                onClick={() => downloadImageFromUrl(generatedImage, `twitter-${brandName || 'post'}-${Date.now()}.png`)}
                                style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                              >
                                📥 Download Image
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (generatedImage) {
                                  setShowRegenerateWarning(true);
                                } else {
                                  forceRegenerateImage();
                                }
                              }}
                              disabled={isGeneratingImage}
                              style={{
                                backgroundColor: isGeneratingImage ? colors.gray : colors.primaryDark,
                                color: 'white',
                                padding: '8px 16px',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: isGeneratingImage ? 'not-allowed' : 'pointer',
                                opacity: isGeneratingImage ? 0.6 : 1
                              }}
                            >
                              {isGeneratingImage ? '⏳ Generating...' : generatedImage ? '🔄 Generate New Image' : '🎨 Generate Image'}
                            </button>
                          </div>
                        </div>
                        {isGeneratingImage ? (
                          <div style={{ backgroundColor: '#F9FAFB', padding: '40px', borderRadius: '8px', border: '2px dashed #E5E7EB', textAlign: 'center' }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
                            <p style={{ fontSize: '16px', fontWeight: '600', color: colors.primaryDark, margin: '0 0 8px 0' }}>Generating your visual...</p>
                            <p style={{ fontSize: '13px', color: colors.gray, margin: 0 }}>Using Gemini Imagen AI to create a professional visual</p>
                          </div>
                        ) : generatedImage ? (
                          <div style={{ backgroundColor: '#000', padding: '8px', borderRadius: '8px', border: '3px solid ' + colors.primary }}>
                            <img src={generatedImage} alt="Generated Twitter Post" style={{ width: '100%', height: 'auto', borderRadius: '4px', display: 'block' }} />
                            <div style={{ marginTop: '8px', padding: '8px', backgroundColor: colors.primaryLight + '20', borderRadius: '4px', textAlign: 'center' }}>
                              <p style={{ fontSize: '12px', color: colors.primaryDark, fontWeight: '600', margin: 0 }}>✅ Visual generated with Gemini Imagen</p>
                            </div>
                          </div>
                        ) : (
                          <div style={{ backgroundColor: '#F9FAFB', padding: '32px', borderRadius: '8px', border: '2px dashed #E5E7EB', textAlign: 'center' }}>
                            <div style={{ fontSize: '48px', marginBottom: '8px' }}>🎨</div>
                            <p style={{ fontSize: '14px', color: colors.gray, margin: '0 0 8px 0' }}>No image generated yet</p>
                            <p style={{ fontSize: '12px', color: '#9CA3AF', margin: 0 }}>Click "Generate Image" to create a visual for this post</p>
                          </div>
                        )}
                      </div>

                      {selectedEvent.content.content_type === 'Daily Tweets' && selectedEvent.content.daily_tweets ? (
                        // Daily Tweets (3 wordplay variations)
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <div>
                              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🐦 Daily Tweets - 3 Wordplay Variations</h3>
                              {selectedEvent.content.theme && (
                                <div style={{ fontSize: '13px', color: colors.gray, marginTop: '4px' }}>Theme: {selectedEvent.content.theme}</div>
                              )}
                            </div>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.daily_tweets.map((t: any) => t.tweet_text).join('\n\n---\n\n'))}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy All 3
                            </button>
                          </div>
                          {selectedEvent.content.daily_tweets.map((tweet: any, idx: number) => (
                            <div key={idx} style={{ marginBottom: '16px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '12px', fontWeight: '700', color: colors.gray }}>Tweet {idx + 1}/3</span>
                                  {tweet.wordplay_type && (
                                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#1DA1F2', backgroundColor: '#EFF6FF', padding: '2px 8px', borderRadius: '4px', border: '1px solid #BFDBFE' }}>
                                      {tweet.wordplay_type}
                                    </span>
                                  )}
                                </div>
                                <button
                                  onClick={() => copyToClipboard(tweet.tweet_text)}
                                  style={{ backgroundColor: colors.bgGray, color: colors.gray, padding: '4px 10px', border: 'none', borderRadius: '4px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}
                                >
                                  Copy
                                </button>
                              </div>
                              <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.6', color: '#1F2937', fontFamily: 'system-ui', border: '1px solid #E5E7EB' }}>
                                {tweet.tweet_text}
                              </div>
                              <div style={{ marginTop: '4px', fontSize: '11px', color: colors.gray }}>
                                {tweet.tweet_text?.length || tweet.character_count || 0}/280 chars
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : selectedEvent.content.tweets ? (
                        // Thread (legacy support)
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🧵 Twitter Thread (Ready to Post)</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.tweets.join('\n\n'))}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy All Tweets
                            </button>
                          </div>
                          {selectedEvent.content.tweets.map((tweet: string, idx: number) => (
                            <div key={idx} style={{ marginBottom: '16px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span style={{ fontSize: '12px', fontWeight: '700', color: colors.gray }}>Tweet {idx + 1}/{selectedEvent.content.tweets.length}</span>
                                <button
                                  onClick={() => copyToClipboard(tweet)}
                                  style={{ backgroundColor: colors.bgGray, color: colors.gray, padding: '4px 10px', border: 'none', borderRadius: '4px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}
                                >
                                  Copy
                                </button>
                              </div>
                              <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.6', color: '#1F2937', fontFamily: 'system-ui', border: '1px solid #E5E7EB' }}>
                                {tweet}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        // Single Tweet (legacy support)
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🐦 Tweet (Ready to Post)</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.tweet_text)}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy Tweet
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.6', color: '#1F2937', fontFamily: 'system-ui', border: '2px solid #E5E7EB' }}>
                            {selectedEvent.content.tweet_text}
                          </div>
                          {selectedEvent.content.character_count && (
                            <div style={{ marginTop: '8px', fontSize: '12px', color: colors.gray }}>
                              Character count: {selectedEvent.content.character_count}/280
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* YOUTUBE */}
                  {selectedEvent.channel === 'YouTube' && (
                    <div>
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>▶️ Video Title</h3>
                          <button
                            onClick={() => copyToClipboard(selectedEvent.content.video_title)}
                            style={{ backgroundColor: colors.primary, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            Copy
                          </button>
                        </div>
                        <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '15px', fontWeight: '600', color: '#1F2937', border: '2px solid #E5E7EB' }}>
                          {selectedEvent.content.video_title}
                        </div>
                      </div>
                      
                      {selectedEvent.content.video_description && (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>📝 Description</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.video_description)}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              Copy
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '14px', lineHeight: '1.7', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB', maxHeight: '300px', overflow: 'auto' }}>
                            {selectedEvent.content.video_description}
                          </div>
                        </div>
                      )}

                      {(selectedEvent.content.hook_script || selectedEvent.content.script) && (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🎥 Script</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.hook_script || selectedEvent.content.script)}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              Copy
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '14px', lineHeight: '1.7', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB', maxHeight: '400px', overflow: 'auto' }}>
                            {selectedEvent.content.hook_script || selectedEvent.content.script}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* BLOG */}
                  {selectedEvent.channel === 'Blog' && (
                    <div>
                      {/* Image Section */}
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>🖼️ Featured Image</h3>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {generatedImage && (
                              <button
                                onClick={() => downloadImageFromUrl(generatedImage, `blog-${brandName || 'post'}-${Date.now()}.png`)}
                                style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                              >
                                📥 Download Image
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (generatedImage) {
                                  setShowRegenerateWarning(true);
                                } else {
                                  forceRegenerateImage();
                                }
                              }}
                              disabled={isGeneratingImage}
                              style={{
                                backgroundColor: isGeneratingImage ? colors.gray : colors.primaryDark,
                                color: 'white',
                                padding: '8px 16px',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: isGeneratingImage ? 'not-allowed' : 'pointer',
                                opacity: isGeneratingImage ? 0.6 : 1
                              }}
                            >
                              {isGeneratingImage ? '⏳ Generating...' : generatedImage ? '🔄 Generate New Image' : '🎨 Generate Image'}
                            </button>
                          </div>
                        </div>
                        {isGeneratingImage ? (
                          <div style={{ backgroundColor: '#F9FAFB', padding: '40px', borderRadius: '8px', border: '2px dashed #E5E7EB', textAlign: 'center' }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
                            <p style={{ fontSize: '16px', fontWeight: '600', color: colors.primaryDark, margin: '0 0 8px 0' }}>Generating your visual...</p>
                            <p style={{ fontSize: '13px', color: colors.gray, margin: 0 }}>Using Gemini Imagen AI to create a professional visual</p>
                          </div>
                        ) : generatedImage ? (
                          <div style={{ backgroundColor: '#000', padding: '8px', borderRadius: '8px', border: '3px solid ' + colors.primary }}>
                            <img src={generatedImage} alt="Generated Blog Featured Image" style={{ width: '100%', height: 'auto', borderRadius: '4px', display: 'block' }} />
                            <div style={{ marginTop: '8px', padding: '8px', backgroundColor: colors.primaryLight + '20', borderRadius: '4px', textAlign: 'center' }}>
                              <p style={{ fontSize: '12px', color: colors.primaryDark, fontWeight: '600', margin: 0 }}>✅ Visual generated with Gemini Imagen</p>
                            </div>
                          </div>
                        ) : (
                          <div style={{ backgroundColor: '#F9FAFB', padding: '32px', borderRadius: '8px', border: '2px dashed #E5E7EB', textAlign: 'center' }}>
                            <div style={{ fontSize: '48px', marginBottom: '8px' }}>🎨</div>
                            <p style={{ fontSize: '14px', color: colors.gray, margin: '0 0 8px 0' }}>No image generated yet</p>
                            <p style={{ fontSize: '12px', color: '#9CA3AF', margin: 0 }}>Click "Generate Image" to create a featured image for this post</p>
                          </div>
                        )}
                      </div>

                      {/* Blog Title */}
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>📝 Blog Title</h3>
                          <button
                            onClick={() => copyToClipboard(selectedEvent.content.title || selectedEvent.content.blog_title || '')}
                            style={{ backgroundColor: colors.primary, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            Copy
                          </button>
                        </div>
                        <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '18px', fontWeight: '700', color: '#1F2937', border: '2px solid #E5E7EB' }}>
                          {selectedEvent.content.title || selectedEvent.content.blog_title}
                        </div>
                      </div>

                      {/* Meta Description & Keywords */}
                      {selectedEvent.content.meta_description && (
                        <div style={{ marginBottom: '24px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0, marginBottom: '12px' }}>🔍 Meta Description</h3>
                          <div style={{ backgroundColor: '#E0E7FF', padding: '16px', borderRadius: '8px', fontSize: '14px', color: '#3730A3', border: '1px solid #C7D2FE' }}>
                            {selectedEvent.content.meta_description}
                          </div>
                          {selectedEvent.content.target_keyword && (
                            <div style={{ marginTop: '8px', fontSize: '13px', color: colors.gray }}>
                              Target keyword: <strong style={{ color: '#1F2937' }}>{selectedEvent.content.target_keyword}</strong>
                              {selectedEvent.content.estimated_word_count && (
                                <span> | {selectedEvent.content.estimated_word_count} words</span>
                              )}
                              {selectedEvent.content.estimated_read_time && (
                                <span> | {selectedEvent.content.estimated_read_time}</span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Full Article - structured format */}
                      {(selectedEvent.content.introduction || selectedEvent.content.sections) && (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>✍️ Full Article (Ready to Publish)</h3>
                            <button
                              onClick={() => {
                                const intro = selectedEvent.content.introduction || '';
                                const sections = (selectedEvent.content.sections || []).map((s: any) => {
                                  let text = `## ${s.heading}\n\n${s.content}`;
                                  if (s.subsections) {
                                    s.subsections.forEach((sub: any) => {
                                      text += `\n\n### ${sub.heading}\n\n${sub.content}`;
                                    });
                                  }
                                  return text;
                                }).join('\n\n');
                                const conclusion = selectedEvent.content.conclusion || '';
                                copyToClipboard(`# ${selectedEvent.content.title}\n\n${intro}\n\n${sections}\n\n## Conclusion\n\n${conclusion}`);
                              }}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy Full Article
                            </button>
                          </div>

                          {/* Introduction */}
                          {selectedEvent.content.introduction && (
                            <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.8', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB', marginBottom: '16px' }}>
                              {selectedEvent.content.introduction}
                            </div>
                          )}

                          {/* Sections */}
                          {selectedEvent.content.sections?.map((section: any, idx: number) => (
                            <div key={idx} style={{ marginBottom: '20px' }}>
                              <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#1F2937', marginBottom: '12px', paddingBottom: '8px', borderBottom: '3px solid #10B981' }}>
                                {section.heading}
                              </h4>
                              <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.8', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB', marginBottom: '12px' }}>
                                {section.content}
                              </div>
                              {section.subsections?.map((sub: any, subIdx: number) => (
                                <div key={subIdx} style={{ marginLeft: '20px', marginTop: '12px' }}>
                                  <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#4B5563', marginBottom: '8px' }}>
                                    {sub.heading}
                                  </h5>
                                  <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '8px', fontSize: '14px', lineHeight: '1.7', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB' }}>
                                    {sub.content}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}

                          {/* Conclusion */}
                          {selectedEvent.content.conclusion && (
                            <div style={{ marginTop: '16px' }}>
                              <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#1F2937', marginBottom: '12px', paddingBottom: '8px', borderBottom: '3px solid #10B981' }}>
                                Conclusion
                              </h4>
                              <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.8', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB' }}>
                                {selectedEvent.content.conclusion}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Fallback: full_article field (legacy format) */}
                      {selectedEvent.content.full_article && !selectedEvent.content.sections && (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>✍️ Full Article (Ready to Publish)</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.full_article)}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy Article
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.8', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB', maxHeight: '500px', overflow: 'auto' }}>
                            {selectedEvent.content.full_article}
                          </div>
                        </div>
                      )}

                      {/* SEO Info */}
                      {selectedEvent.content.secondary_keywords && (
                        <div style={{ marginBottom: '24px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0, marginBottom: '12px' }}>🏷️ Secondary Keywords</h3>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {selectedEvent.content.secondary_keywords.map((kw: string, idx: number) => (
                              <span key={idx} style={{ backgroundColor: '#F3F4F6', color: '#4B5563', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '500' }}>
                                {kw}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* EMAIL */}
                  {(selectedEvent.channel === 'Email Newsletter' || selectedEvent.channel === 'Email') && (
                    <div>
                      <div style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>📧 Subject Line</h3>
                          <button
                            onClick={() => copyToClipboard(selectedEvent.content.subject_line)}
                            style={{ backgroundColor: colors.primary, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            Copy
                          </button>
                        </div>
                        <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '8px', fontSize: '16px', fontWeight: '600', color: '#1F2937', border: '2px solid #E5E7EB' }}>
                          {selectedEvent.content.subject_line}
                        </div>
                      </div>

                      {selectedEvent.content.preview_text && (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>👁️ Preview Text</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.preview_text)}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '6px 12px', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              Copy
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '8px', fontSize: '14px', color: colors.gray, border: '1px solid #E5E7EB' }}>
                            {selectedEvent.content.preview_text}
                          </div>
                        </div>
                      )}

                      {selectedEvent.content.email_body && (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', margin: 0 }}>✍️ Email Body (Ready to Send)</h3>
                            <button
                              onClick={() => copyToClipboard(selectedEvent.content.email_body)}
                              style={{ backgroundColor: colors.primary, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                            >
                              📋 Copy Email
                            </button>
                          </div>
                          <div style={{ backgroundColor: '#F9FAFB', padding: '20px', borderRadius: '8px', fontSize: '15px', lineHeight: '1.8', color: '#1F2937', whiteSpace: 'pre-wrap', border: '1px solid #E5E7EB', maxHeight: '500px', overflow: 'auto' }}>
                            {selectedEvent.content.email_body}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>📄</div>
                  <p style={{ fontSize: '16px', fontWeight: '600' }}>No content available yet</p>
                  <p style={{ fontSize: '14px' }}>Generate content to see it here</p>
                </div>
              )}
            </div>
            
            {/* Modal Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #E5E7EB',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px'
            }}>
              <button
                onClick={() => setShowContentModal(false)}
                style={{
                  backgroundColor: '#F3F4F6',
                  color: '#4B5563',
                  padding: '8px 20px',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterContentCalendar;
