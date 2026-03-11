# Confluence to JIRA Task Creator

A JavaScript script that reads Confluence documents and automatically creates child tasks in JIRA epics based on the content using AI-powered task extraction.

## Features

- ✅ Reads content from Confluence pages via API
- ✅ **AI-powered task parsing** using LLM (Zhipu GLM-4.7, OpenAI, or OpenRouter)
- ✅ Intelligent task extraction based on headings and content structure
- ✅ Automatic section and priority detection
- ✅ Creates JIRA issues linked to an epic
- ✅ Rate limiting to avoid API throttling
- ✅ Detailed error handling and reporting
- ✅ Environment-based configuration

## Prerequisites

- Node.js (v14 or higher)
- Confluence account with API access
- JIRA account with API access
- LLM API access (Zhipu AI, OpenAI, or OpenRouter)

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from the example:
```bash
cp .env.example .env
```

## Configuration

### Get API Tokens

**Confluence API Token:**
1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Click "Create API token"
3. Label it (e.g., "Confluence to JIRA Script")
4. Copy the token

**JIRA API Token:**
1. Use the same link as above (tokens work for both)
2. Or create a separate token for JIRA

**LLM API Key:**

**Option 1: Zhipu AI (Recommended - GLM-4.7)**
1. Go to https://open.bigmodel.cn/
2. Register and get your API key
3. The script is pre-configured for GLM-4.7 model

**Option 2: OpenAI**
1. Go to https://platform.openai.com/api-keys
2. Create an API key
3. Set `LLM_PROVIDER=openai` in your .env

**Option 3: OpenRouter (supports many models)**
1. Go to https://openrouter.ai/
2. Get your API key
3. Set `LLM_PROVIDER=openrouter` in your .env

### Configure Environment Variables

Edit `.env` with your settings:

```env
# Confluence Configuration
CONFLUENCE_BASE_URL=https://your-domain.atlassian.net/wiki
CONFLUENCE_USERNAME=your-email@example.com
CONFLUENCE_API_TOKEN=your-api-token-here
CONFLUENCE_PAGE_ID=123456789

# JIRA Configuration
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=your-api-token-here
JIRA_PROJECT_KEY=PROJ
JIRA_EPIC_KEY=PROJ-123

# LLM Configuration (Zhipu AI - Recommended)
LLM_PROVIDER=zai
LLM_API_KEY=your-zhipu-api-key
LLM_API_URL=https://open.bigmodel.cn/api/paas/v4
LLM_MODEL=glm-4.7
```

**To find your Confluence Page ID:**
- Navigate to your page in Confluence
- The URL will be like: `https://domain.atlassian.net/wiki/pages/123456789`
- The number at the end is the Page ID

**To find your Epic Key:**
- Navigate to your epic in JIRA
- The key is in the URL and page title (e.g., `PROJ-123`)

## Usage

Run the script:
```bash
npm start
```

Or directly:
```bash
node confluence-to-jira.js
```

## AI-Powered Task Extraction

The script uses an LLM to intelligently analyze your Confluence content and extract actionable tasks. The AI:

- **Analyzes document structure** to identify headings and sections
- **Extracts actionable items** from various formats (bullet points, requirements, etc.)
- **Organizes tasks by section** based on document hierarchy
- **Estimates priority** based on context and importance
- **Breaks down complex features** into implementable tasks

### Example Confluence Content

```markdown
# Project Requirements

## Backend Features
- Implement user authentication with JWT
- Create database schema for users and posts
- Set up REST API endpoints
- Add input validation middleware

## Frontend Features
* Design responsive UI layouts
* Implement login page
* Create dashboard components
* Add real-time updates

## High Priority Items
- Security audit and penetration testing
- Performance optimization for API responses
```

The AI will extract tasks like:
- `[Backend] Implement user authentication with JWT (high)`
- `[Backend] Create database schema for users and posts (medium)`
- `[Frontend] Design responsive UI layouts (medium)`
- `[High Priority Items] Security audit and penetration testing (high)`

## LLM Configuration

### Supported Providers

**Zhipu AI (Recommended)**
```env
LLM_PROVIDER=zai
LLM_API_KEY=your-zhipu-api-key
LLM_API_URL=https://open.bigmodel.cn/api/paas/v4
LLM_MODEL=glm-4.7
```

**OpenAI**
```env
LLM_PROVIDER=openai
LLM_API_KEY=your-openai-api-key
LLM_MODEL=gpt-4
# LLM_API_URL can be left empty for default OpenAI endpoint
```

**OpenRouter**
```env
LLM_PROVIDER=openrouter
LLM_API_KEY=your-openrouter-api-key
LLM_API_URL=https://openrouter.ai/api/v1
LLM_MODEL=zai/glm-4.7
# Or use other models like: anthropic/claude-3-haiku, google/gemini-pro, etc.
```

## Customization

### Modify the LLM Prompt

Edit the `systemPrompt` in the `parseTasksFromContent` function to customize how tasks are extracted:

```javascript
const systemPrompt = `You are an expert at analyzing project documentation...
// Add your custom instructions here
`;
```

### Change Issue Type

Modify the `issuetype` field in the `createJiraIssue` function:

```javascript
issuetype: {
  name: 'Story' // Change from 'Task' to 'Story', 'Bug', etc.
}
```

### Add Custom Fields

Add additional fields in `createJiraIssue`:

```javascript
fields: {
  // ... existing fields
  priority: {
    name: 'High'  // This is already set automatically by the AI
  },
  labels: ['confluence-import', 'automated'],
  components: [{
    name: 'Backend'
  }]
}
```

## Troubleshooting

### "Authentication failed"
- Verify your API tokens are correct
- Check that your username/email is correct
- Ensure tokens haven't expired

### "Page not found"
- Verify the Confluence Page ID is correct
- Check that your account has access to the page
- Ensure the CONFLUENCE_BASE_URL is correct

### "Epic not found"
- Verify the Epic Key is correct
- Check that your account has access to the epic
- Ensure the project key matches

### Rate Limiting
- The script includes a 1-second delay between requests
- For large numbers of tasks, increase the `delay` value:
```javascript
const delay = 2000; // 2 seconds
```

## Security Notes

- Never commit `.env` to version control
- Keep API tokens secure
- Use read-only tokens when possible
- Consider using a dedicated service account

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!
