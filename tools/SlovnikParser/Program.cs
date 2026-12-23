using System.Text.Encodings.Web;
using System.Text.Json;

namespace SlovnikParser;

public static class Program
{
    private const string DefaultUrl = "https://doc.fipi.ru/navigator-podgotovki/navigator-ege/2026/ru-1-fonetika.pdf";

    private static string FindDefaultOutput()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);

        while (directory is not null)
        {
            string docs = Path.Combine(directory.FullName, "docs");

            if (File.Exists(Path.Combine(docs, "index.html")))
            {
                return Path.Combine(docs, "words.json");
            }

            directory = directory.Parent;
        }

        throw new DirectoryNotFoundException("Не найдена папка docs с файлом index.html");
    }

    public static async Task<int> Main(string[] args)
    {
        string source = args.Length > 0 ? args[0] : DefaultUrl;
        string output = args.Length > 1 ? args[1] : FindDefaultOutput();

        byte[] pdf = await PdfLoader.LoadAsync(source);
        List<string> lines = PdfTextExtractor.ExtractLines(pdf);
        List<WordEntry> words = WordParser.Parse(lines);

        //if (words.Count < 100)
        //{
        //    Console.Error.WriteLine($"Найдено всего {words.Count} слов, файл {output} не изменён.");

        //    return 1;
        //}

        var options = new JsonSerializerOptions
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        };

        await File.WriteAllTextAsync(output, JsonSerializer.Serialize(words, options));

        Console.WriteLine($"Сохранено слов: {words.Count}");

        return 0;
    }
}
