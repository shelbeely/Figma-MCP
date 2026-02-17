# Examples

This document provides examples of using the Figma MCP server.

## Prerequisites

1. You have a Figma Personal Access Token
2. You have built the server (`npm run build`)
3. You have set the `FIGMA_ACCESS_TOKEN` environment variable

## Example 1: Get File Information

Find information about a Figma file:

**File URL**: `https://www.figma.com/file/ABC123XYZ/My-Design-File`
**File Key**: `ABC123XYZ`

**Tool**: `get_file_info`

**Parameters**:
```json
{
  "file_key": "ABC123XYZ"
}
```

**Expected Output**:
```json
{
  "name": "My Design File",
  "lastModified": "2024-01-15T10:30:00Z",
  "version": "123456",
  "documentType": "DOCUMENT",
  "documentName": "My Design File"
}
```

## Example 2: List All Components

List all components in a file:

**Tool**: `list_exportable_nodes`

**Parameters**:
```json
{
  "file_key": "ABC123XYZ",
  "filter_type": "COMPONENT"
}
```

**Expected Output**:
```json
{
  "total": 25,
  "nodes": [
    {
      "id": "123:456",
      "name": "Button/Primary",
      "type": "COMPONENT",
      "path": "Design System > Components > Button/Primary"
    },
    {
      "id": "123:789",
      "name": "Icon/Home",
      "type": "COMPONENT",
      "path": "Design System > Icons > Icon/Home"
    }
  ]
}
```

## Example 3: Export Specific Nodes as SVG

Export specific components as SVG:

**Tool**: `export_as_svg`

**Parameters**:
```json
{
  "file_key": "ABC123XYZ",
  "node_ids": ["123:456", "123:789"]
}
```

**Expected Output**:
```json
{
  "exports": [
    {
      "nodeId": "123:456",
      "svg": "<svg width=\"100\" height=\"40\" ...></svg>"
    },
    {
      "nodeId": "123:789",
      "svg": "<svg width=\"24\" height=\"24\" ...></svg>"
    }
  ]
}
```

## Example 4: Export All Icons

Export all components that are icons:

**Tool**: `export_all_assets_as_svg`

**Parameters**:
```json
{
  "file_key": "ABC123XYZ",
  "filter_type": "COMPONENT",
  "limit": 100
}
```

**Expected Output**:
```json
{
  "total": 25,
  "exports": [
    {
      "nodeId": "123:456",
      "name": "Icon/Home",
      "type": "COMPONENT",
      "svg": "<svg ...></svg>"
    },
    {
      "nodeId": "123:789",
      "name": "Icon/Search",
      "type": "COMPONENT",
      "svg": "<svg ...></svg>"
    }
  ]
}
```

## Example 5: Export All Frames

Export all frames from a file:

**Tool**: `export_all_assets_as_svg`

**Parameters**:
```json
{
  "file_key": "ABC123XYZ",
  "filter_type": "FRAME",
  "limit": 50
}
```

## Common Node Types

- `COMPONENT` - Reusable design components
- `COMPONENT_SET` - Component variants
- `FRAME` - Top-level frames/artboards
- `GROUP` - Grouped elements
- `VECTOR` - Vector shapes
- `RECTANGLE`, `ELLIPSE`, `STAR`, `LINE`, etc. - Geometric shapes

## Tips

### Finding Node IDs

1. Use `list_exportable_nodes` first to see all available nodes
2. Filter by type to narrow down results
3. Use the node IDs from the response in `export_as_svg`

### Batch Exports

For exporting many assets:
- Use `export_all_assets_as_svg` instead of calling `export_as_svg` multiple times
- Set a reasonable `limit` to avoid rate limiting
- The server automatically batches requests to avoid URL length limits

### Rate Limiting

The server handles rate limiting automatically:
- It will wait and retry when rate limited
- You'll see delays between requests on lower-tier plans
- Consider upgrading the Figma plan for higher rate limits

### Optimizing Exports

1. **Use filters**: Filter by `COMPONENT` if you only need components
2. **Set limits**: Don't export more than you need
3. **Cache results**: Save the SVG output to avoid re-exporting

## Working with Claude

When using with Claude Desktop or other MCP clients:

**Ask natural questions**:
- "What components are in this Figma file ABC123XYZ?"
- "Export all icons from file ABC123XYZ as SVG"
- "Show me the first 10 frames from file ABC123XYZ"

**The AI will**:
1. Use `list_exportable_nodes` to find what's available
2. Filter and identify the right nodes
3. Use `export_as_svg` or `export_all_assets_as_svg` to get the SVGs
4. Format and present the results to you

## Error Handling

### Common Errors

**"Figma access token is required"**
- Set the `FIGMA_ACCESS_TOKEN` environment variable

**"Rate limited"**
- Wait for the retry period (the server handles this automatically)
- Consider the file's plan tier

**"Figma API error (403)"**
- Check that your token has access to the file
- Ensure the file is not private or you have permission

**"Figma API error (404)"**
- Verify the file key is correct
- Check that the file exists and hasn't been deleted

## Advanced Usage

### Extracting All Assets to Files

While the MCP server returns SVG content in JSON, you can ask Claude to:
1. Export all assets
2. Save each SVG to a separate file
3. Organize by type or name

Example prompt:
```
"Export all components from Figma file ABC123XYZ and save each as a separate SVG file in a 'components' directory"
```

### Building Asset Libraries

Use the server to:
1. List all components by type
2. Export them systematically
3. Build a local asset library
4. Sync periodically to keep assets up to date
