export function upperCaseFirstLetterOfEachWord(string?: string) {
  if (!string) return ""
  return string.replace(
    /\S+/gu,
    (word: string) => word[0].toUpperCase() + word.slice(1),
  )
}
