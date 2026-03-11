# Quick Setup Guide - LLM-Powered Task Extraction

## What's Changed

The script now uses **AI-powered task extraction** instead of hardcoded regex patterns. This means:

- ✅ **Intelligent parsing** - The LLM understands context and structure
- ✅ **Better task organization** - Tasks are grouped by section/heading
- ✅ **Priority detection** - AI estimates priority based on context
- ✅ **Flexible input** - Works with any document format, not just specific patterns

## Quick Start

### 1. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### 2. Get Your Zhipu AI API Key

1. Go to https://open.bigmodel.cn/
2. Register for a free account
3. Navigate to API Keys section
4. Create a new API key
5. Copy it to your `.env` file:

```env
LLM_PROVIDER=zai
LLM_API_KEY=your-zhipu-api-key-here
LLM_API_URL=https://open.bigmodel.cn/api/paas/v4
LLM_MODEL=glm-4.7
```

### 3. Configure Confluence and JIRA

Edit your `.env` file with your credentials:

```env
# Confluence
CONFLUENCE_BASE_URL=https://your-domain.atlassian.net/wiki
CONFLUENCE_USERNAME=your-email@example.com
CONFLUENCE_API_TOKEN=your-confluence-token
CONFLUENCE_PAGE_ID=123456789

# JIRA
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=your-jira-token
JIRA_PROJECT_KEY=PROJ
JIRA_EPIC_KEY=PROJ-123
```

### 4. Test Your Configuration

Run the test script to verify everything works:

```bash
npm test
```

This will check:
- Environment variables are set
- Confluence API connection works
- LLM can parse tasks from your content

### 5. Run the Script

Once testing passes, create JIRA issues:

```bash
npm start
```

## How the AI Extracts Tasks

The LLM analyzes your Confluence content and:

1. **Identifies sections** based on headings (H1, H2, H3, etc.)
2. **Extracts actionable items** from:
   - Bullet points and numbered lists
   - Feature descriptions
   - Requirements and specifications
   - Action items under headings
3. **Organizes by section** - Tasks inherit their section from the heading
4. **Estimates priority** - Based on keywords like "critical", "important", etc.

### Example Input

```markdown
# Feature Development

## Backend
- Implement user authentication with JWT
- Create database schema
- Set up REST API endpoints

## High Priority
- Security audit
- Performance optimization
```

### Example Output

The AI will extract tasks like:
- `[Backend] Implement user authentication with JWT (medium)`
- `[Backend] Create database schema (medium)`
- `[High Priority] Security audit (high)`
- `[High Priority] Performance optimization (high)`

## Alternative LLM Providers

### OpenAI

```env
LLM_PROVIDER=openai
LLM_API_KEY=your-openai-api-key
LLM_MODEL=gpt-4
# LLM_API_URL can be empty
```

### OpenRouter (supports many models)

```env
LLM_PROVIDER=openrouter
LLM_API_KEY=your-openrouter-key
LLM_API_URL=https://openrouter.ai/api/v1
LLM_MODEL=zai/glm-4.7
# Or: anthropic/claude-3-haiku, google/gemini-pro, etc.
```

## Troubleshooting

### LLM API Errors

**Error**: "LLM_API_KEY is required"
- Make sure you've set `LLM_API_KEY` in your `.env` file

**Error**: "Authentication failed"
- Verify your API key is correct
- Check that the API URL matches your provider

**Error**: "Model not found"
- Verify the model name is correct for your provider
- For Zhipu AI, use `glm-4.7` or `glm-4`

### No Tasks Found

If the LLM doesn't find tasks:
- Check that your Confluence page has content
- Ensure the content has actionable items
- Run the test script to see a preview of the content

### Rate Limiting

The script includes rate limiting for JIRA API (1 second delay). For LLM rate limits, you can add delays in the `parseTasksFromContent` function if needed.

## Advanced Customization

### Modify the AI Prompt

Edit the `systemPrompt` in `confluence-to-jira.js` to customize task extraction behavior:

```javascript
const systemPrompt = `You are an expert at analyzing project documentation...
// Add your custom instructions here
- Focus on technical implementation tasks
- Exclude administrative tasks
// etc.
`;
```

### Adjust AI Temperature

Modify the `temperature` parameter in the LLM call:

```javascript
temperature: 0.3  // Lower = more focused, Higher = more creative
```

### Custom Task Fields

Add additional fields to the task output in the system prompt, then handle them in `createJiraIssue`.

## Support

For issues or questions:
- Check the main README.md for detailed documentation
- Run `npm test` to diagnose configuration issues
- Review the console output for detailed error messages
