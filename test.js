#!/usr/bin/env node

/**
 * Simple test script to verify Figma MCP server setup
 * Usage: FIGMA_ACCESS_TOKEN=your-token node test.js file-key
 */

const FIGMA_ACCESS_TOKEN = process.env.FIGMA_ACCESS_TOKEN;
const fileKey = process.argv[2];

if (!FIGMA_ACCESS_TOKEN) {
  console.error('❌ Error: FIGMA_ACCESS_TOKEN environment variable is not set');
  console.error('Usage: FIGMA_ACCESS_TOKEN=your-token node test.js <file-key>');
  process.exit(1);
}

if (!fileKey) {
  console.error('❌ Error: File key is required');
  console.error('Usage: FIGMA_ACCESS_TOKEN=your-token node test.js <file-key>');
  console.error('Example: FIGMA_ACCESS_TOKEN=your-token node test.js ABC123XYZ');
  process.exit(1);
}

console.log('🔍 Testing Figma API access...\n');

async function testFigmaAccess() {
  try {
    // Test basic file access
    console.log(`1. Fetching file info for: ${fileKey}`);
    const response = await fetch(`https://api.figma.com/v1/files/${fileKey}`, {
      headers: {
        'X-Figma-Token': FIGMA_ACCESS_TOKEN,
      },
    });

    if (!response.ok) {
      if (response.status === 403) {
        console.error('❌ Error 403: Access denied. Check that your token has access to this file.');
      } else if (response.status === 404) {
        console.error('❌ Error 404: File not found. Check that the file key is correct.');
      } else if (response.status === 401) {
        console.error('❌ Error 401: Unauthorized. Check that your FIGMA_ACCESS_TOKEN is valid.');
      } else {
        console.error(`❌ Error ${response.status}: ${await response.text()}`);
      }
      process.exit(1);
    }

    const data = await response.json();
    console.log('✅ Successfully connected to Figma API');
    console.log(`   File name: ${data.name}`);
    console.log(`   Last modified: ${data.lastModified}`);
    console.log(`   Version: ${data.version}\n`);

    // Count exportable nodes
    let componentCount = 0;
    let frameCount = 0;
    
    function countNodes(node) {
      if (node.type === 'COMPONENT') componentCount++;
      if (node.type === 'FRAME') frameCount++;
      if (node.children) {
        node.children.forEach(countNodes);
      }
    }
    
    countNodes(data.document);
    
    console.log('2. File structure analysis:');
    console.log(`   📦 Components: ${componentCount}`);
    console.log(`   🖼️  Frames: ${frameCount}\n`);

    console.log('✅ All tests passed!');
    console.log('\n📚 Next steps:');
    console.log('   1. Build the server: npm run build');
    console.log('   2. Configure MCP client (see MCP_CONFIG.md)');
    console.log('   3. Test with the MCP client\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testFigmaAccess();
