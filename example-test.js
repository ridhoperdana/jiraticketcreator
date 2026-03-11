/**
 * Example test script for Confluence to JIRA integration
 *
 * This script demonstrates how to use the module programmatically
 * and can be used for testing your API configuration.
 */

require('dotenv').config();
const { fetchConfluencePage, parseTasksFromContent } = require('./confluence-to-jira');

/**
 * Test 1: Verify environment variables are set
 */
function testEnvironmentVariables() {
  console.log('=== Testing Environment Variables ===\n');

  const requiredVars = [
    'CONFLUENCE_BASE_URL',
    'CONFLUENCE_USERNAME',
    'CONFLUENCE_API_TOKEN',
    'CONFLUENCE_PAGE_ID',
    'JIRA_BASE_URL',
    'JIRA_USERNAME',
    'JIRA_API_TOKEN',
    'JIRA_PROJECT_KEY',
    'JIRA_EPIC_KEY',
    'LLM_API_KEY'
  ];

  const missingVars = requiredVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    console.log('❌ Missing environment variables:');
    missingVars.forEach(varName => console.log(`   - ${varName}`));
    console.log('\nPlease copy .env.example to .env and fill in your values.');
    return false;
  }

  console.log('✅ All required environment variables are set.');
  console.log('\nConfiguration:');
  console.log(`  Confluence Base URL: ${process.env.CONFLUENCE_BASE_URL}`);
  console.log(`  Confluence Page ID: ${process.env.CONFLUENCE_PAGE_ID}`);
  console.log(`  JIRA Base URL: ${process.env.JIRA_BASE_URL}`);
  console.log(`  JIRA Project: ${process.env.JIRA_PROJECT_KEY}`);
  console.log(`  JIRA Epic: ${process.env.JIRA_EPIC_KEY}`);
  console.log(`  LLM Provider: ${process.env.LLM_PROVIDER || 'zai'}`);
  console.log(`  LLM Model: ${process.env.LLM_MODEL || 'glm-4.7'}`);

  return true;
}

/**
 * Test 2: Test Confluence API connection
 */
async function testConfluenceConnection() {
  console.log('\n=== Testing Confluence Connection ===\n');

  try {
    const content = await fetchConfluencePage();
    console.log('✅ Successfully connected to Confluence API');
    console.log(`   Content length: ${content.length} characters`);
    console.log(`   Content preview: ${content.substring(0, 150)}...`);
    return true;
  } catch (error) {
    console.log('❌ Failed to connect to Confluence API');
    console.log(`   Error: ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
    }
    return false;
  }
}

/**
 * Test 3: Test LLM task parsing
 */
async function testTaskParsing() {
  console.log('\n=== Testing LLM Task Parsing ===\n');

  try {
    const content = await fetchConfluencePage();
    const tasks = await parseTasksFromContent(content);

    console.log(`✅ LLM task parsing completed`);
    console.log(`   Found ${tasks.length} tasks`);

    if (tasks.length > 0) {
      console.log('\n   Sample tasks:');
      tasks.slice(0, 5).forEach((task, index) => {
        const section = task.section ? ` [${task.section}]` : '';
        const priority = task.priority ? ` (${task.priority})` : '';
        console.log(`   ${index + 1}.${section}${priority} ${task.description.substring(0, 60)}...`);
      });

      if (tasks.length > 5) {
        console.log(`   ... and ${tasks.length - 5} more`);
      }
    } else {
      console.log('   ⚠️  No tasks found. Make sure your Confluence page contains:');
      console.log('      - Actionable items under headings');
      console.log('      - Feature descriptions or requirements');
      console.log('      - Implementation tasks or TODO items');
      console.log('   The LLM will intelligently extract tasks from your content structure.');
    }

    return tasks.length > 0;
  } catch (error) {
    console.log('❌ Failed to parse tasks');
    console.log(`   Error: ${error.message}`);
    return false;
  }
}

/**
 * Run all tests
 */
async function runTests() {
  console.log('🧪 Confluence to JIRA - Configuration Test');
  console.log('==============================================\n');

  const envOk = testEnvironmentVariables();
  if (!envOk) {
    process.exit(1);
  }

  const confluenceOk = await testConfluenceConnection();
  if (!confluenceOk) {
    console.log('\n⚠️  Confluence connection failed. Please check your credentials.');
    console.log('   Skipping remaining tests.');
    process.exit(1);
  }

  await testTaskParsing();

  console.log('\n=== Test Summary ===');
  console.log('Environment variables: ✅');
  console.log('Confluence connection: ✅');
  console.log('Task parsing: ' + (await testTaskParsing() ? '✅' : '⚠️'));
  console.log('\n🎉 Configuration test complete!');
  console.log('\nTo run the full script and create JIRA issues, use:');
  console.log('  npm start');
  console.log('  or');
  console.log('  node confluence-to-jira.js');
}

// Run tests if executed directly
if (require.main === module) {
  runTests().catch(error => {
    console.error('❌ Test error:', error);
    process.exit(1);
  });
}

module.exports = {
  testEnvironmentVariables,
  testConfluenceConnection,
  testTaskParsing
};
