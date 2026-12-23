using System.Text.RegularExpressions;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;

namespace SlovnikParser;

public static class PdfTextExtractor
{
    private const string SectionHeader = "Имена существительные";
    private const string StopSection = "Обратите внимание!";

    private static readonly Regex WordRegex = new(
        @"[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*");

    public static List<string> ExtractLines(byte[] pdf)
    {
        var lines = new List<string>();
        using PdfDocument document = PdfDocument.Open(pdf);

        foreach (Page page in document.GetPages())
        {
            HashSet<string> boldWords = FindBoldWords(page);
            string text = ContentOrderTextExtractor.GetText(page);

            foreach (string line in text.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                if (line.Contains(StopSection))
                {
                    return lines;
                }

                if (line.StartsWith(SectionHeader) || boldWords.Contains(Word(line)))
                {
                    lines.Add(line);
                }
            }
        }

        return lines;
    }

    private static HashSet<string> FindBoldWords(Page page)
    {
        var boldWords = new HashSet<string>();

        foreach (Word word in page.GetWords())
        {
            int boldLetters = word.Letters.Count(l => l.FontName?.Contains("Bold", StringComparison.OrdinalIgnoreCase) == true);

            if (boldLetters > word.Letters.Count / 2)
            {
                boldWords.Add(Word(word.Text));
            }
        }

        boldWords.Remove("");

        return boldWords;
    }

    private static string Word(string text)
    {
        return WordRegex.Match(text.Normalize()).Value;
    }
}