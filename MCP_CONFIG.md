# Example MCP Configuration

This server can be integrated with MCP-compatible clients like Claude Desktop.

## Claude Desktop Configuration

Add this to your Claude Desktop configuration file:

### macOS
`~/Library/Application Support/Claude/claude_desktop_config.json`

### Windows
`%APPDATA%\Claude\claude_desktop_config.json`

### Linux
`~/.config/Claude/claude_desktop_config.json`

## Configuration Example

```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["/absolute/path/to/Figma-MCP/build/index.js"],
      "env": {
        "FIGMA_ACCESS_TOKEN": "your-figma-personal-access-token-here"
      }
    }
  }
}
```

## Using with npm

If you install the package globally:

```bash
npm install -g .
```

Then you can use:

```json
{
  "mcpServers": {
    "figma": {
      "command": "figma-mcp-server",
      "env": {
        "FIGMA_ACCESS_TOKEN": "your-figma-personal-access-token-here"
      }
    }
  }
}
```

## Environment Variables

Instead of putting the token in the config file, you can set it as a system environment variable:

```bash
export FIGMA_ACCESS_TOKEN="your-token-here"
```

Then in the config:

```json
{
  "mcpServers": {
    "figma": {
      "command": "node",
      "args": ["/absolute/path/to/Figma-MCP/build/index.js"]
    }
  }
}
```

## Testing the Connection

After adding the configuration:

1. Restart Claude Desktop
2. Look for the Figma tools in the tools menu
3. Try using `get_file_info` with a Figma file key

## Example Usage in Claude

Once configured, you can ask Claude things like:

- "List all components in Figma file ABC123XYZ"
- "Export all icons from Figma file ABC123XYZ as SVG"
- "Show me the structure of Figma file ABC123XYZ"
- "Export these specific nodes as SVG: [node-id-1, node-id-2]"

## Troubleshooting

### Server not appearing in Claude

1. Check that the path to `index.js` is absolute and correct
2. Verify the server builds without errors (`npm run build`)
3. Check Claude's logs for startup errors
4. Ensure Node.js is in your PATH

### Authentication errors

1. Verify your `FIGMA_ACCESS_TOKEN` is set correctly
2. Check that the token has not expired
3. Ensure the token has access to the files you're trying to access

### Rate limiting

If you see rate limit errors:
1. The server will automatically retry after the wait period
2. Consider the plan tier of the Figma file (Starter plans have very low limits)
3. Reduce the `limit` parameter when exporting all assets
