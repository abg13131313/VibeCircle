/**
 * Social Media Publishing Service
 * Week 4: Multi-platform publishing with media upload support
 */

import { supabase } from '../config/supabase';
import { socialAuthService, SocialPlatform, SocialAccount } from './socialAuth';
import { errorLogger } from './errorLogger';
type GeneratedContent = { content: string; [key: string]: unknown };

export interface PublishRequest {
  contentId: string;
  accountId: string;
  content: GeneratedContent;
  scheduledTime?: Date;
  mediaUrls?: string[];
}

export interface PublishResult {
  success: boolean;
  postId?: string;
  postUrl?: string;
  error?: string;
  platformData?: any;
}

export interface MediaUploadResult {
  mediaId: string;
  url?: string;
  error?: string;
}

class SocialPublisher {
  /**
   * Publish content to social media platform
   */
  async publish(request: PublishRequest): Promise<PublishResult> {
    console.log(`📤 Publishing content ${request.contentId} to account ${request.accountId}`);

    try {
      // Get account details
      const { data: account, error: accountError } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('id', request.accountId)
        .single();

      if (accountError || !account) {
        throw new Error('Social account not found');
      }

      // Get valid access token (refreshes if needed)
      const accessToken = await socialAuthService.getValidToken(request.accountId);

      // Create publishing history record
      const historyId = await this.createPublishingHistory(request, account.platform);

      let result: PublishResult;

      // Publish to platform
      try {
        switch (account.platform) {
          case 'instagram':
            result = await this.publishToInstagram(request, account, accessToken);
            break;
          case 'linkedin':
            result = await this.publishToLinkedIn(request, account, accessToken);
            break;
          case 'twitter':
            result = await this.publishToTwitter(request, account, accessToken);
            break;
          case 'youtube':
            result = await this.publishToYouTube(request, account, accessToken);
            break;
          case 'facebook':
            result = await this.publishToFacebook(request, account, accessToken);
            break;
          default:
            throw new Error(`Unsupported platform: ${account.platform}`);
        }

        // Update publishing history
        await this.updatePublishingHistory(historyId, 'published', result);

        // Update generated_content record
        await this.updateGeneratedContent(request.contentId, request.accountId, result);

        console.log(`✅ Successfully published to ${account.platform}: ${result.postUrl}`);
        return result;
      } catch (error: any) {
        // Log error
        await errorLogger.logPublishError(
          account.platform,
          request.contentId,
          error.message,
          error,
          account.brand_id
        );

        // Update publishing history
        await this.updatePublishingHistory(historyId, 'failed', {
          success: false,
          error: error.message,
        });

        throw error;
      }
    } catch (error: any) {
      console.error('❌ Publishing failed:', error);
      return {
        success: false,
        error: error.message || 'Publishing failed',
      };
    }
  }

  /**
   * Publish to Instagram
   */
  private async publishToInstagram(
    request: PublishRequest,
    account: SocialAccount,
    accessToken: string
  ): Promise<PublishResult> {
    try {
      const igUserId = account.account_id;

      // Upload media first if available
      let mediaId: string | undefined;
      if (request.mediaUrls && request.mediaUrls.length > 0) {
        const uploadResult = await this.uploadInstagramMedia(
          igUserId,
          request.mediaUrls[0],
          request.content.content,
          accessToken
        );
        if (uploadResult.error) {
          throw new Error(uploadResult.error);
        }
        mediaId = uploadResult.mediaId;
      }

      // Create container for media post
      const containerUrl = `https://graph.instagram.com/v18.0/${igUserId}/media`;
      const containerParams: any = {
        caption: request.content.content,
        access_token: accessToken,
      };

      if (mediaId) {
        containerParams.media_id = mediaId;
      } else {
        // Text-only posts need to be carousel or media posts
        throw new Error('Instagram requires at least one image for posts');
      }

      const containerResponse = await fetch(containerUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(containerParams),
      });

      if (!containerResponse.ok) {
        const error = await containerResponse.json();
        throw new Error(error.error?.message || 'Failed to create Instagram container');
      }

      const containerData = await containerResponse.json();

      // Publish the container
      const publishUrl = `https://graph.instagram.com/v18.0/${igUserId}/media_publish`;
      const publishResponse = await fetch(publishUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: containerData.id,
          access_token: accessToken,
        }),
      });

      if (!publishResponse.ok) {
        const error = await publishResponse.json();
        throw new Error(error.error?.message || 'Failed to publish to Instagram');
      }

      const publishData = await publishResponse.json();

      return {
        success: true,
        postId: publishData.id,
        postUrl: `https://www.instagram.com/p/${publishData.id}/`,
        platformData: publishData,
      };
    } catch (error: any) {
      console.error('❌ Instagram publish error:', error);
      throw error;
    }
  }

  /**
   * Upload media to Instagram
   */
  private async uploadInstagramMedia(
    igUserId: string,
    imageUrl: string,
    caption: string,
    accessToken: string
  ): Promise<MediaUploadResult> {
    try {
      const url = `https://graph.instagram.com/v18.0/${igUserId}/media`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: imageUrl,
          caption,
          access_token: accessToken,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Media upload failed');
      }

      const data = await response.json();
      return { mediaId: data.id };
    } catch (error: any) {
      return { mediaId: '', error: error.message };
    }
  }

  /**
   * Publish to LinkedIn
   */
  private async publishToLinkedIn(
    request: PublishRequest,
    account: SocialAccount,
    accessToken: string
  ): Promise<PublishResult> {
    try {
      const authorId = `urn:li:person:${account.account_id}`;

      const shareData: any = {
        author: authorId,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: request.content.content,
            },
            shareMediaCategory: request.mediaUrls ? 'IMAGE' : 'NONE',
          },
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
        },
      };

      // Add media if available
      if (request.mediaUrls && request.mediaUrls.length > 0) {
        const mediaAsset = await this.uploadLinkedInMedia(
          authorId,
          request.mediaUrls[0],
          accessToken
        );
        if (mediaAsset.mediaId) {
          shareData.specificContent['com.linkedin.ugc.ShareContent'].media = [
            {
              status: 'READY',
              media: mediaAsset.mediaId,
            },
          ];
        }
      }

      const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: JSON.stringify(shareData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to publish to LinkedIn');
      }

      const data = await response.json();
      const postId = data.id;

      return {
        success: true,
        postId,
        postUrl: `https://www.linkedin.com/feed/update/${postId}/`,
        platformData: data,
      };
    } catch (error: any) {
      console.error('❌ LinkedIn publish error:', error);
      throw error;
    }
  }

  /**
   * Upload media to LinkedIn
   */
  private async uploadLinkedInMedia(
    authorId: string,
    imageUrl: string,
    accessToken: string
  ): Promise<MediaUploadResult> {
    try {
      // Register upload
      const registerResponse = await fetch(
        'https://api.linkedin.com/v2/assets?action=registerUpload',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            registerUploadRequest: {
              recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
              owner: authorId,
              serviceRelationships: [
                {
                  relationshipType: 'OWNER',
                  identifier: 'urn:li:userGeneratedContent',
                },
              ],
            },
          }),
        }
      );

      const registerData = await registerResponse.json();
      const uploadUrl = registerData.value.uploadMechanism[
        'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'
      ].uploadUrl;
      const asset = registerData.value.asset;

      // Download image
      const imageResponse = await fetch(imageUrl);
      const imageBlob = await imageResponse.blob();

      // Upload to LinkedIn
      await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: imageBlob,
      });

      return { mediaId: asset };
    } catch (error: any) {
      return { mediaId: '', error: error.message };
    }
  }

  /**
   * Publish to Twitter
   */
  private async publishToTwitter(
    request: PublishRequest,
    account: SocialAccount,
    accessToken: string
  ): Promise<PublishResult> {
    try {
      const tweetData: any = {
        text: request.content.content,
      };

      // Upload media if available
      if (request.mediaUrls && request.mediaUrls.length > 0) {
        const mediaIds: string[] = [];
        for (const mediaUrl of request.mediaUrls.slice(0, 4)) {
          // Twitter allows max 4 images
          const uploadResult = await this.uploadTwitterMedia(mediaUrl, accessToken);
          if (uploadResult.mediaId) {
            mediaIds.push(uploadResult.mediaId);
          }
        }
        if (mediaIds.length > 0) {
          tweetData.media = { media_ids: mediaIds };
        }
      }

      const response = await fetch('https://api.twitter.com/2/tweets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tweetData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || error.title || 'Failed to publish to Twitter');
      }

      const data = await response.json();
      const tweetId = data.data.id;

      return {
        success: true,
        postId: tweetId,
        postUrl: `https://twitter.com/i/web/status/${tweetId}`,
        platformData: data,
      };
    } catch (error: any) {
      console.error('❌ Twitter publish error:', error);
      throw error;
    }
  }

  /**
   * Upload media to Twitter
   */
  private async uploadTwitterMedia(
    mediaUrl: string,
    accessToken: string
  ): Promise<MediaUploadResult> {
    try {
      // Download media
      const response = await fetch(mediaUrl);
      const blob = await response.blob();
      const base64 = await this.blobToBase64(blob);

      // Upload to Twitter (v1.1 API for media upload)
      const uploadResponse = await fetch('https://upload.twitter.com/1.1/media/upload.json', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `media_data=${encodeURIComponent(base64)}`,
      });

      if (!uploadResponse.ok) {
        throw new Error('Media upload failed');
      }

      const data = await uploadResponse.json();
      return { mediaId: data.media_id_string };
    } catch (error: any) {
      return { mediaId: '', error: error.message };
    }
  }

  /**
   * Publish to YouTube
   */
  private async publishToYouTube(
    request: PublishRequest,
    account: SocialAccount,
    accessToken: string
  ): Promise<PublishResult> {
    try {
      // YouTube requires video file - this is a placeholder
      // In real implementation, you'd upload video file
      throw new Error('YouTube video upload requires direct video file access');

      // Example structure (not functional without video file):
      /*
      const metadata = {
        snippet: {
          title: request.content.content.substring(0, 100),
          description: request.content.content,
          categoryId: '22', // People & Blogs
        },
        status: {
          privacyStatus: 'public',
        },
      };

      // Upload video using multipart upload
      // This requires actual video file handling
      */
    } catch (error: any) {
      console.error('❌ YouTube publish error:', error);
      throw error;
    }
  }

  /**
   * Publish to Facebook
   */
  private async publishToFacebook(
    request: PublishRequest,
    account: SocialAccount,
    accessToken: string
  ): Promise<PublishResult> {
    try {
      const pageId = account.account_id;

      const postData: any = {
        message: request.content.content,
        access_token: accessToken,
      };

      // Add media if available
      if (request.mediaUrls && request.mediaUrls.length > 0) {
        postData.url = request.mediaUrls[0]; // For link/image posts
      }

      const endpoint = request.mediaUrls
        ? `https://graph.facebook.com/v18.0/${pageId}/photos`
        : `https://graph.facebook.com/v18.0/${pageId}/feed`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to publish to Facebook');
      }

      const data = await response.json();
      const postId = data.id || data.post_id;

      return {
        success: true,
        postId,
        postUrl: `https://www.facebook.com/${postId}`,
        platformData: data,
      };
    } catch (error: any) {
      console.error('❌ Facebook publish error:', error);
      throw error;
    }
  }

  /**
   * Create publishing history record
   */
  private async createPublishingHistory(
    request: PublishRequest,
    platform: SocialPlatform
  ): Promise<string> {
    const { data, error } = await supabase
      .from('publishing_history')
      .insert([
        {
          content_id: request.contentId,
          social_account_id: request.accountId,
          status: 'publishing',
          scheduled_for: request.scheduledTime?.toISOString(),
        },
      ])
      .select('id')
      .single();

    if (error) {
      console.error('❌ Failed to create publishing history:', error);
      throw error;
    }

    return data.id;
  }

  /**
   * Update publishing history
   */
  private async updatePublishingHistory(
    historyId: string,
    status: 'published' | 'failed',
    result: PublishResult
  ): Promise<void> {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (result.success) {
      updateData.published_at = new Date().toISOString();
      updateData.platform_post_id = result.postId;
      updateData.platform_url = result.postUrl;
      updateData.platform_response = result.platformData;
    } else {
      updateData.error_message = result.error;
    }

    const { error } = await supabase
      .from('publishing_history')
      .update(updateData)
      .eq('id', historyId);

    if (error) {
      console.error('❌ Failed to update publishing history:', error);
    }
  }

  /**
   * Update generated_content with publishing info
   */
  private async updateGeneratedContent(
    contentId: string,
    accountId: string,
    result: PublishResult
  ): Promise<void> {
    const { error } = await supabase
      .from('generated_content')
      .update({
        social_account_id: accountId,
        published_post_id: result.postId,
        published_url: result.postUrl,
        status: result.success ? 'published' : 'failed',
        publish_error: result.error,
        last_publish_attempt_at: new Date().toISOString(),
      })
      .eq('id', contentId);

    if (error) {
      console.error('❌ Failed to update content status:', error);
    }
  }

  /**
   * Convert Blob to Base64
   */
  private async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Schedule post for later publishing
   */
  async schedulePost(request: PublishRequest): Promise<string> {
    const { data, error } = await supabase
      .from('publishing_history')
      .insert([
        {
          content_id: request.contentId,
          social_account_id: request.accountId,
          status: 'scheduled',
          scheduled_for: request.scheduledTime?.toISOString(),
        },
      ])
      .select('id')
      .single();

    if (error) {
      throw error;
    }

    console.log(`⏰ Post scheduled for ${request.scheduledTime}`);
    return data.id;
  }

  /**
   * Get publishing history for content
   */
  async getPublishingHistory(contentId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('publishing_history')
      .select('*, social_accounts(*)')
      .eq('content_id', contentId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Failed to fetch publishing history:', error);
      return [];
    }

    return data || [];
  }
}

export const socialPublisher = new SocialPublisher();
