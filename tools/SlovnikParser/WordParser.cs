using System.Text.RegularExpressions;

namespace SlovnikParser;

public static class WordParser
{
    private const string Vowels = "аеёиоуыэюя";
    private const string StartLine = "Имена существительные";
    private const string GroupWord = "word";

    private static readonly Regex EntryRegex = new(
        @"^(?<word>[А-Яа-яЁё]*)(?<hint>$|[\d*\s*,;(«\n].*)");

    public static List<WordEntry> Parse(IEnumerable<string> lines)
    {
        var result = new Dictionary<string, WordEntry>();

        List<string> all = lines.ToList();

        int start = all.FindLastIndex(l => l.StartsWith(StartLine));

        foreach (string line in all.Skip(start + 1))
        {
            WordEntry? entry = ParseLine(line);

            if (entry is not null)
            {
                result.TryAdd($"{entry.Word}|{entry.Stress}", entry);
            }
        }

        return result.Values.ToList();
    }

    private static WordEntry? ParseLine(string line)
    {
        Match match = EntryRegex.Match(line.Normalize());

        if (!match.Success)
        {
            return null;
        }

        string word = match.Groups[GroupWord].Value;
        int stress = FindStress(word);

        if (stress < 0 || word.Count(c => Vowels.Contains(char.ToLower(c))) < 2)
        {
            return null;
        }

        return new WordEntry(word.ToLower().Replace("ё", "е"), stress);
    }

    private static int FindStress(string word)
    {
        var capitals = new List<int>();

        for (int i = 0; i < word.Length; i++)
        {
            if (char.IsUpper(word[i]) && Vowels.Contains(char.ToLower(word[i])))
            {
                capitals.Add(i);
            }
        }

        if (capitals.Count == 1)
        {
            return capitals[0];
        }

        return -1;
    }
}
