namespace SlovnikParser;

public static class PdfLoader
{
    public static async Task<byte[]> LoadAsync(string source)
    {
        if (!source.StartsWith("http"))
        {
            return await File.ReadAllBytesAsync(source);
        }

        using var client = new HttpClient();
        client.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0");

        return await client.GetByteArrayAsync(source);
    }
}
