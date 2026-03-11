#!/usr/bin/env node

/**
 * Confluence to JIRA Task Creator
 *
 * This script reads a Confluence document and creates child tasks in a JIRA epic
 * based on the content found in the document.
 *
 * Requirements:
 * - Node.js with axios (npm install axios)
 * - Confluence API token
 * - JIRA API token
 *
 * Usage:
 *   node confluence-to-jira.js
 */

require('dotenv').config();
const axios = require('axios');
const OpenAI = require('openai');

// Configuration - load from environment variables or replace with your values
const config = {
  // Confluence Configuration
  confluence: {
    baseUrl: process.env.CONFLUENCE_BASE_URL || 'https://your-domain.atlassian.net/wiki',
    username: process.env.CONFLUENCE_USERNAME || 'your-email@example.com',
    apiToken: process.env.CONFLUENCE_API_TOKEN || 'your-confluence-api-token',
    pageId: process.env.CONFLUENCE_PAGE_ID || 'page-id-here'
  },

  // JIRA Configuration
  jira: {
    baseUrl: process.env.JIRA_BASE_URL || 'https://your-domain.atlassian.net',
    username: process.env.JIRA_USERNAME || 'your-email@example.com',
    apiToken: process.env.JIRA_API_TOKEN || 'your-jira-api-token',
    projectKey: process.env.JIRA_PROJECT_KEY || 'PROJ',
    epicKey: process.env.JIRA_EPIC_KEY || 'PROJ-123'
  },

  // LLM Configuration for task parsing
  llm: {
    provider: process.env.LLM_PROVIDER || 'zai', // 'zai', 'openai', 'openrouter'
    apiKey: process.env.LLM_API_KEY || '',
    apiURL: process.env.LLM_API_URL || 'https://api.zhipu.cn/v4',
    model: process.env.LLM_MODEL || 'glm-4.7'
  }
};

/**
 * Authenticate with Confluence API
 */
async function getConfluenceClient() {
  const auth = Buffer.from(`${config.confluence.username}:${config.confluence.apiToken}`).toString('base64');

  return axios.create({
    baseURL: config.confluence.baseUrl,
    headers: {
      'Authorization': `Basic ${auth}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    }
  });
}

/**
 * Authenticate with JIRA API
 */
async function getJIRAClient() {
  const auth = Buffer.from(`${config.jira.username}:${config.jira.apiToken}`).toString('base64');

  return axios.create({
    baseURL: config.jira.baseUrl,
    headers: {
      'Authorization': `Basic ${auth}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    }
  });
}

/**
 * Fetch Confluence page content
 */
async function fetchConfluencePage() {
  try {
    const client = await getConfluenceClient();

    console.log(`Fetching Confluence page: ${config.confluence.pageId}`);

    const response = await client.get(
      `/rest/api/content/${config.confluence.pageId}?expand=body.storage`
    );

    const content = response.data.body.storage.value;
    console.log(`✓ Successfully fetched page content (${content.length} characters)`);

    return content;
  } catch (error) {
    if (error.response) {
      console.error(`❌ Error fetching Confluence page: ${error.response.status} - ${error.response.data.message || error.response.statusText}`);
    } else {
      console.error(`❌ Error fetching Confluence page: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Create LLM client for task parsing
 */
function createLLMClient() {
  const { provider, apiKey, apiURL, model } = config.llm;

  if (!apiKey) {
    throw new Error('LLM_API_KEY is required for LLM-based task parsing. Please set it in your .env file.');
  }

  // For zai provider (Zhipu AI) or custom OpenAI-compatible API
  if (provider === 'zai' || provider === 'openrouter') {
    return new OpenAI({
      apiKey: apiKey,
      baseURL: apiURL
    });
  }

  // For standard OpenAI
  return new OpenAI({
    apiKey: apiKey
  });
}

/**
 * Parse tasks from Confluence content using LLM
 * Uses AI to intelligently extract tasks based on headings and content structure
 */
async function parseTasksFromContent(content) {
  try {
    console.log('🤖 Using LLM to parse tasks from Confluence content...');
    console.log(`   Provider: ${config.llm.provider}`);
    console.log(`   Model: ${config.llm.model}`);

    const llm = createLLMClient();

    // Convert HTML content to plain text for better LLM understanding
    const plainText = content
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/li>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<h([1-6])>/gi, '\n# ')
      .replace(/<\/h[1-6]>/gi, '\n')
      .replace(/<li>/gi, '- ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .trim();

    // Build the system prompt for task extraction
    const systemPrompt = `You are an expert at analyzing project documentation and extracting actionable tasks. Your goal is to read through Confluence content and identify specific, actionable tasks that need to be completed.

## Task Extraction Rules

1. **Look for tasks under headings and sections** - Tasks are often organized under category headers
2. **Identify actionable items** - Look for verbs and specific actions that need to be taken
3. **Extract from various formats**:
   - Bullet points that describe work to be done
   - Numbered lists of requirements
   - Checklist items
   - Action items under headings
   - Requirements or specifications that imply tasks
4. **Break down complex items** - If a heading describes a complex feature, break it down into smaller, implementable tasks
5. **Be specific but concise** - Task descriptions should be clear and actionable

## What NOT to extract

- General information or descriptions
- Headers that are just categories (e.g., "Backend", "Frontend")
- Non-actionable content
- Already completed items (marked as done)
- Questions or discussions

## Output Format

Return ONLY a valid JSON array of task objects. Each task should have:
- description: A clear, concise task description (string)
- section: The heading/category under which this task belongs (string, optional)
- priority: Estimated priority based on context (string: "high", "medium", "low", optional)

Example output:
[
  {
    "description": "Implement user authentication with JWT tokens",
    "section": "Backend",
    "priority": "high"
  },
  {
    "description": "Design login page UI mockups",
    "section": "Frontend"
  }
]

CRITICAL: Return ONLY the JSON array. Do not include any explanations, markdown code blocks, or additional content.`;

    const userPrompt = `Please analyze this Confluence content and extract all actionable tasks. Return a JSON array of task objects.\n\n${plainText}`;

    // Make the LLM API call
    const response = await llm.chat.completions.create({
      model: config.llm.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' } // Request JSON response
    });

    // Extract token usage if available
    if (response.usage) {
      console.log(`   Tokens: ${response.usage.prompt_tokens} prompt, ${response.usage.completion_tokens} completion, ${response.usage.total_tokens} total`);
    }

    // Parse the LLM response
    const content_response = response.choices[0]?.message?.content || '[]';

    let tasks;
    try {
      // Try to parse as-is first
      tasks = JSON.parse(content_response);
    } catch (parseError) {
      // If that fails, try to extract JSON from markdown code blocks
      const jsonMatch = content_response.match(/```(?:json)?\s*(\[[\s\S]*?\])\s*```/);
      if (jsonMatch) {
        tasks = JSON.parse(jsonMatch[1]);
      } else {
        // Last resort: try to find any JSON array in the response
        const arrayMatch = content_response.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
          tasks = JSON.parse(arrayMatch[0]);
        } else {
          throw new Error('Could not parse LLM response as JSON');
        }
      }
    }

    // Ensure tasks is an array
    if (!Array.isArray(tasks)) {
      // If response is an object with a tasks key or similar
      if (typeof tasks === 'object' && tasks !== null) {
        tasks = tasks.tasks || tasks.items || tasks.taskList || [];
      } else {
        tasks = [];
      }
    }

    // Normalize task objects
    const normalizedTasks = tasks.map(task => ({
      description: task.description || task.task || task.title || task.name || '',
      section: task.section || task.category || task.heading || '',
      priority: task.priority || 'medium',
      source: 'LLM'
    })).filter(task => task.description.length >= 3); // Filter out very short descriptions

    console.log(`✓ LLM extracted ${normalizedTasks.length} tasks from Confluence document`);

    if (normalizedTasks.length === 0) {
      console.log('⚠ No tasks found by LLM. Sample content (first 500 chars):');
      console.log(plainText.substring(0, 500));
    }

    return normalizedTasks;

  } catch (error) {
    console.error('❌ Error parsing tasks with LLM:', error.message);

    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Details: ${JSON.stringify(error.response.data, null, 2)}`);
    }

    // Fallback to empty array if LLM fails
    console.log('⚠ Falling back to empty task list due to LLM error');
    return [];
  }
}

/**
 * Create a child issue in JIRA
 */
async function createJiraIssue(jiraClient, task, index) {
  try {
    // Build summary with section prefix if available
    let summary = task.description.substring(0, 200);
    if (task.section) {
      summary = `[${task.section}] ${summary}`;
    }

    const issueData = {
      fields: {
        project: {
          key: config.jira.projectKey
        },
        summary: summary,
        description: {
          version: 1,
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: task.description
                }
              ]
            },
            ...(task.section ? [{
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: `\nSection: ${task.section}`
                }
              ]
            }] : []),
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: `\n\nSource: Confluence page ${config.confluence.pageId}`
                }
              ]
            }
          ]
        },
        issuetype: {
          name: 'Task' // Change to 'Story', 'Bug', etc. as needed
        },
        // Link to epic
        customfield_10000: config.jira.epicKey, // This is the standard custom field ID for epics
        // Map LLM priority to JIRA priority
        priority: {
          name: task.priority === 'high' ? 'High' : task.priority === 'low' ? 'Low' : 'Medium'
        },
        // Additional fields you might want to set:
        // labels: ['confluence-import', ...(task.section ? [`section-${task.section.toLowerCase().replace(/\s+/g, '-')}`] : [])]
      }
    };

    console.log(`Creating issue: ${issueData.fields.summary}`);

    const response = await jiraClient.post('/rest/api/3/issue', issueData);

    const issueKey = response.data.key;
    console.log(`✓ Created issue: ${issueKey}`);

    return {
      success: true,
      key: issueKey,
      description: task.description,
      section: task.section
    };
  } catch (error) {
    console.error(`❌ Error creating issue for task: "${task.description.substring(0, 50)}..."`);
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Message: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      console.error(`   Error: ${error.message}`);
    }

    return {
      success: false,
      description: task.description,
      error: error.message
    };
  }
}

/**
 * Create multiple issues in JIRA (with rate limiting)
 */
async function createJiraIssues(tasks) {
  if (tasks.length === 0) {
    console.log('⚠ No tasks to create in JIRA');
    return [];
  }

  const jiraClient = await getJIRAClient();
  const results = [];

  console.log(`\nCreating ${tasks.length} issues in epic ${config.jira.epicKey}...`);

  // Process tasks with a delay to avoid rate limiting
  const delay = 1000; // 1 second delay between requests

  for (let i = 0; i < tasks.length; i++) {
    const result = await createJiraIssue(jiraClient, tasks[i], i);
    results.push(result);

    // Wait before next request (except for last item)
    if (i < tasks.length - 1) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return results;
}

/**
 * Display summary of results
 */
function displaySummary(results) {
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  console.log('\n=== Summary ===');
  console.log(`Total issues: ${results.length}`);
  console.log(`✓ Successfully created: ${successful.length}`);
  console.log(`✗ Failed: ${failed.length}`);

  if (successful.length > 0) {
    console.log('\nCreated issues:');
    successful.forEach(r => {
      const section = r.section ? ` [${r.section}]` : '';
      console.log(`  - ${r.key}:${section} ${r.description.substring(0, 60)}...`);
    });
  }

  if (failed.length > 0) {
    console.log('\nFailed issues:');
    failed.forEach(r => {
      console.log(`  - ${r.description.substring(0, 60)}... (${r.error})`);
    });
  }
}

/**
 * Main execution function
 */
async function main() {
  console.log('🚀 Confluence to JIRA Task Creator');
  console.log('===================================\n');

  try {
    // Step 1: Fetch Confluence content
    const content = await fetchConfluencePage();

    // Step 2: Parse tasks from content using LLM
    const tasks = await parseTasksFromContent(content);

    if (tasks.length === 0) {
      console.log('\n⚠ No tasks found to process. Exiting.');
      return;
    }

    // Display found tasks
    console.log('\nFound tasks:');
    tasks.forEach((task, index) => {
      const section = task.section ? ` [${task.section}]` : '';
      const priority = task.priority ? ` (${task.priority})` : '';
      console.log(`  ${index + 1}.${section} ${priority}${task.description.substring(0, 70)}...`);
    });

    // Step 3: Create JIRA issues
    const results = await createJiraIssues(tasks);

    // Step 4: Display summary
    displaySummary(results);

  } catch (error) {
    console.error('\n❌ Fatal error:', error.message);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main().catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

module.exports = {
  fetchConfluencePage,
  parseTasksFromContent,
  createJiraIssues,
  config
};