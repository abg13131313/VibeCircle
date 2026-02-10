# Social Media Integration Architecture

## Overview
This document outlines the architecture and implementation plan for connecting social media platforms to enable auto-posting functionality.

## Supported Platforms

### 1. Instagram
- **API**: Instagram Graph API (via Facebook)
- **Authentication**: OAuth 2.0
- **Permissions Required**:
  - `instagram_basic`
  - `instagram_content_publish`
  - `pages_read_engagement`
- **Publishing Capabilities**:
  - Single image posts with captions
  - Carousel posts (multiple images)
  - Stories
  - Reels
- **Limitations**:
  - Requires Facebook Business Account
  - Instagram must be a Business or Creator account
  - Posts require approval/review process

### 2. LinkedIn
- **API**: LinkedIn Marketing API
- **Authentication**: OAuth 2.0
- **Permissions Required**:
  - `w_member_social`
  - `r_basicprofile`
- **Publishing Capabilities**:
  - Text posts
  - Image posts
  - Link shares
  - Document shares
- **Limitations**:
  - Rate limits: 500 requests per day per app per user

### 3. Twitter/X
- **API**: Twitter API v2
- **Authentication**: OAuth 2.0
- **Permissions Required**:
  - `tweet.read`
  - `tweet.write`
  - `users.read`
- **Publishing Capabilities**:
  - Tweets (up to 280 characters)
  - Threads (multiple connected tweets)
  - Media attachments (images, videos, GIFs)
- **Limitations**:
  - Tweet limit: 2400 tweets per day
  - Media size limits

### 4. YouTube
- **API**: YouTube Data API v3
- **Authentication**: OAuth 2.0
- **Permissions Required**:
  - `https://www.googleapis.com/auth/youtube.upload`
  - `https://www.googleapis.com/auth/youtube`
- **Publishing Capabilities**:
  - Video uploads
  - Set title, description, tags
  - Schedule publishing
- **Limitations**:
  - Video file size limits
  - Processing time required

### 5. Facebook Pages
- **API**: Facebook Graph API
- **Authentication**: OAuth 2.0
- **Permissions Required**:
  - `pages_manage_posts`
  - `pages_read_engagement`
- **Publishing Capabilities**:
  - Text posts
  - Image/video posts
  - Link shares
- **Limitations**:
  - Requires Page access token

## Database Schema

### New Table: `social_accounts`
```sql
CREATE TABLE social_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,
  platform VARCHAR(50) NOT NULL, -- 'instagram', 'linkedin', 'twitter', 'youtube', 'facebook'
  account_name VARCHAR(255),
  account_id VARCHAR(255), -- Platform-specific user/page ID
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMP WITH TIME ZONE,
  scope TEXT[], -- Granted permissions
  profile_data JSONB, -- Profile info (name, avatar, follower count, etc.)
  is_active BOOLEAN DEFAULT true,
  connected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_social_accounts_brand_id ON social_accounts(brand_id);
CREATE INDEX idx_social_accounts_platform ON social_accounts(platform);
```

### Update Table: `generated_content`
Add fields to track publishing status:
```sql
ALTER TABLE generated_content
ADD COLUMN social_account_id UUID REFERENCES social_accounts(id),
ADD COLUMN published_post_id VARCHAR(255), -- Platform-specific post ID
ADD COLUMN publish_error TEXT,
ADD COLUMN publish_attempts INTEGER DEFAULT 0,
ADD COLUMN last_publish_attempt_at TIMESTAMP WITH TIME ZONE;
```

## Implementation Plan

### Phase 1: Authentication Infrastructure (Week 1)

1. **Create OAuth Service** (`src/services/socialAuth.ts`)
   ```typescript
   interface OAuthConfig {
     clientId: string;
     clientSecret: string;
     redirectUri: string;
     scopes: string[];
   }

   class SocialAuthService {
     async initiateAuth(platform: string): Promise<string>; // Returns auth URL
     async handleCallback(code: string, platform: string): Promise<SocialAccount>;
     async refreshToken(accountId: string): Promise<void>;
     async revokeAccess(accountId: string): Promise<void>;
   }
   ```

2. **Create Social Accounts Manager Component** (`components/SocialAccountsManager.tsx`)
   - Display connected accounts
   - Connect new accounts button
   - Disconnect/remove accounts
   - Show account status (active, expired, error)
   - Test connection functionality

3. **Environment Variables Setup**
   ```env
   # Instagram (via Facebook)
   VITE_FACEBOOK_APP_ID=
   VITE_FACEBOOK_APP_SECRET=
   VITE_FACEBOOK_REDIRECT_URI=

   # LinkedIn
   VITE_LINKEDIN_CLIENT_ID=
   VITE_LINKEDIN_CLIENT_SECRET=
   VITE_LINKEDIN_REDIRECT_URI=

   # Twitter
   VITE_TWITTER_CLIENT_ID=
   VITE_TWITTER_CLIENT_SECRET=
   VITE_TWITTER_REDIRECT_URI=

   # YouTube (via Google)
   VITE_GOOGLE_CLIENT_ID=
   VITE_GOOGLE_CLIENT_SECRET=
   VITE_GOOGLE_REDIRECT_URI=
   ```

### Phase 2: Publishing Infrastructure (Week 2)

1. **Create Publishing Service** (`src/services/socialPublisher.ts`)
   ```typescript
   interface PublishRequest {
     accountId: string;
     content: GeneratedContent;
     scheduledTime?: Date;
   }

   interface PublishResult {
     success: boolean;
     postId?: string;
     postUrl?: string;
     error?: string;
   }

   class SocialPublisher {
     async publishToInstagram(request: PublishRequest): Promise<PublishResult>;
     async publishToLinkedIn(request: PublishRequest): Promise<PublishResult>;
     async publishToTwitter(request: PublishRequest): Promise<PublishResult>;
     async publishToYouTube(request: PublishRequest): Promise<PublishResult>;
   }
   ```

2. **Create Publishing Queue System**
   - Queue pending posts
   - Retry failed posts with exponential backoff
   - Monitor rate limits
   - Handle scheduling

3. **Update MasterContentCalendar Component**
   - Add "Publish Now" button for connected accounts
   - Show publishing status
   - Display published post URLs
   - Handle publishing errors

### Phase 3: Auto-Publishing (Week 3)

1. **Create Scheduling Service** (`src/services/scheduler.ts`)
   - Background job to check scheduled posts
   - Automatic publishing at scheduled times
   - Notification system for publish status

2. **Create Webhook Handlers** (optional)
   - Receive platform notifications
   - Track engagement metrics
   - Update post status

3. **Update SchedulingQueue Component**
   - Select which accounts to publish to
   - Multi-platform scheduling
   - Auto-publish toggle per post

### Phase 4: Analytics & Monitoring (Week 4)

1. **Create Analytics Service** (`src/services/socialAnalytics.ts`)
   - Fetch post performance data
   - Track engagement (likes, comments, shares)
   - Follower growth tracking

2. **Update AnalyticsDashboard Component**
   - Real engagement data instead of mock data
   - Performance by platform
   - Best posting times analysis

3. **Error Handling & Logging**
   - Comprehensive error logging
   - User-friendly error messages
   - Retry mechanism for transient failures

## Security Considerations

1. **Token Storage**
   - Never store tokens in localStorage
   - Use secure HTTP-only cookies or server-side storage
   - Encrypt tokens at rest
   - Implement token rotation

2. **API Key Protection**
   - Never expose API keys in client-side code
   - Use environment variables
   - Implement backend proxy for API calls

3. **Rate Limiting**
   - Implement client-side rate limiting
   - Queue requests to avoid hitting platform limits
   - Graceful degradation when limits reached

4. **User Permissions**
   - Request minimal required permissions
   - Explain why each permission is needed
   - Allow users to revoke access anytime

## Testing Strategy

1. **Unit Tests**
   - OAuth flow
   - Token refresh logic
   - Publishing logic
   - Error handling

2. **Integration Tests**
   - End-to-end publishing flow
   - Multi-platform scheduling
   - Error recovery

3. **Manual Testing**
   - Test with actual social media accounts
   - Verify posts appear correctly
   - Test scheduling accuracy

## Deployment Checklist

- [ ] Register apps on all platforms
- [ ] Configure OAuth redirect URIs
- [ ] Set up environment variables
- [ ] Deploy database migrations
- [ ] Test OAuth flows in production
- [ ] Test publishing to each platform
- [ ] Set up monitoring and alerts
- [ ] Create user documentation
- [ ] Add help/support resources

## Future Enhancements

1. **Content Optimization**
   - Platform-specific content variations
   - Automatic hashtag suggestions
   - Image format optimization per platform

2. **Advanced Scheduling**
   - Optimal posting time recommendations
   - A/B testing support
   - Content recycling

3. **Engagement Management**
   - Comment monitoring
   - Auto-responses
   - Sentiment analysis

4. **Additional Platforms**
   - TikTok
   - Pinterest
   - Reddit
   - Discord

## Resources & Documentation

- [Instagram Graph API](https://developers.facebook.com/docs/instagram-api)
- [LinkedIn Marketing API](https://docs.microsoft.com/en-us/linkedin/marketing/)
- [Twitter API v2](https://developer.twitter.com/en/docs/twitter-api)
- [YouTube Data API](https://developers.google.com/youtube/v3)
- [Facebook Graph API](https://developers.facebook.com/docs/graph-api)

## Support & Maintenance

- **Token Refresh**: Automated daily
- **API Version Updates**: Quarterly review
- **Rate Limit Monitoring**: Real-time alerts
- **Error Handling**: Comprehensive logging with user-friendly messages
