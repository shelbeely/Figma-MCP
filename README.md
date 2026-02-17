# Figma MCP Server

A Model Context Protocol (MCP) server for Figma that enables AI coding agents to extract assets as SVGs from Figma files. This server uses Personal Access Token (PAT) authentication and respects Figma's rate limits.

## Features

- 🔐 **PAT Authentication**: Works in copilot coding agent environments without OAuth
- ⚡ **Rate Limiting**: Built-in rate limiter that respects Figma's API rate limits
- 🎨 **SVG Export**: Extract all assets from Figma files as SVGs
- 🔍 **Asset Discovery**: List and filter exportable nodes (components, frames, etc.)
- 📦 **Batch Export**: Export multiple assets efficiently

## Installation

```bash
npm install
npm run build
```

## Configuration

### Get a Figma Personal Access Token

1. Go to [Figma Account Settings](https://www.figma.com/developers/api#access-tokens)
2. Navigate to "Personal access tokens"
3. Click "Generate new token"
4. Give it a descriptive name (e.g., "MCP Server")
5. Copy the token (you won't be able to see it again!)

### Set Environment Variable

```bash
export FIGMA_ACCESS_TOKEN="your-personal-access-token-here"
```

Or create a `.env` file (not recommended for production):
```
FIGMA_ACCESS_TOKEN=your-personal-access-token-here
```

### Test Your Setup

After setting the token, test the connection:

```bash
node test.js <your-file-key>
```

Example:
```bash
FIGMA_ACCESS_TOKEN="your-token" node test.js ABC123XYZ
```

This will verify that your token works and show basic file information.

## Usage

### Running the Server

```bash
npm start
```

Or directly:
```bash
node build/index.js
```

### Available Tools

#### 1. `get_file_info`
Get information about a Figma file including its structure and metadata.

**Parameters:**
- `file_key` (string, required): The Figma file key from the file URL

**Example:**
```json
{
  "file_key": "ABC123XYZ"
}
```

#### 2. `list_exportable_nodes`
List all exportable nodes (frames, components, etc.) in a Figma file.

**Parameters:**
- `file_key` (string, required): The Figma file key
- `filter_type` (string, optional): Filter by node type (e.g., "COMPONENT", "FRAME")

**Example:**
```json
{
  "file_key": "ABC123XYZ",
  "filter_type": "COMPONENT"
}
```

#### 3. `export_as_svg`
Export specific nodes from a Figma file as SVG.

**Parameters:**
- `file_key` (string, required): The Figma file key
- `node_ids` (array of strings, required): Array of node IDs to export

**Example:**
```json
{
  "file_key": "ABC123XYZ",
  "node_ids": ["123:456", "123:789"]
}
```

#### 4. `export_all_assets_as_svg`
Export all assets from a Figma file as SVG (main use case).

**Parameters:**
- `file_key` (string, required): The Figma file key
- `filter_type` (string, optional): Filter by node type
- `limit` (number, optional): Maximum number of assets to export (default: 50)

**Example:**
```json
{
  "file_key": "ABC123XYZ",
  "filter_type": "COMPONENT",
  "limit": 100
}
```

## Finding the File Key

The file key is part of the Figma file URL:
```
https://www.figma.com/file/ABC123XYZ/My-Design-File
                            ^^^^^^^^^
                            This is the file key
```

## Rate Limiting

This server implements a token bucket rate limiter that:
- Respects Figma's rate limit headers
- Handles 429 (Too Many Requests) responses with automatic retry
- Uses conservative default limits (10 requests/minute)
- Adjusts based on `Retry-After` headers

Figma's rate limits vary by plan tier:
- **Starter**: Very limited (6 requests/month for some endpoints)
- **Professional**: 10-50 requests/minute depending on endpoint tier
- **Organization/Enterprise**: 15-150 requests/minute

For more information, see [Figma's Rate Limits Documentation](https://developers.figma.com/docs/rest-api/rate-limits/).

## Exportable Node Types

The server can export the following node types:
- `COMPONENT` - Figma components
- `COMPONENT_SET` - Component sets (variants)
- `FRAME` - Frames
- `GROUP` - Groups
- `VECTOR` - Vector shapes
- `BOOLEAN_OPERATION` - Boolean operations
- `STAR`, `LINE`, `ELLIPSE`, `REGULAR_POLYGON`, `RECTANGLE` - Geometric shapes
- `TEXT` - Text layers

## Error Handling

The server handles various error scenarios:
- Missing or invalid access token
- Rate limiting (429 errors)
- Invalid file keys
- Network errors
- Invalid node IDs

All errors are returned with descriptive messages to help troubleshoot issues.

## Development

### Build
```bash
npm run build
```

### Watch Mode
```bash
npm run watch
```

## Technical Details

### Architecture
- **TypeScript**: Fully typed for better development experience
- **MCP SDK**: Uses `@modelcontextprotocol/sdk` for MCP protocol implementation
- **Rate Limiter**: Custom token bucket implementation
- **Figma API**: Direct REST API integration with PAT authentication

### Dependencies
- `@modelcontextprotocol/sdk`: MCP protocol implementation
- `zod`: Schema validation

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues related to:
- **This MCP server**: Open an issue in this repository
- **Figma API**: Check [Figma's Developer Documentation](https://developers.figma.com/)
- **MCP Protocol**: Check [Model Context Protocol Documentation](https://modelcontextprotocol.io/)

## Security Notes

⚠️ **Never commit your Personal Access Token to version control!**
- Use environment variables
- Add `.env` to `.gitignore`
- Rotate tokens if exposed

## Acknowledgments

Built with:
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Figma REST API](https://developers.figma.com/docs/rest-api/)