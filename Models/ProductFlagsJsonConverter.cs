using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Testing.Models
{
    public sealed class ProductFlagsJsonConverter : JsonConverter<ProductFlags>
    {
        public override ProductFlags Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        {
            return reader.TokenType switch
            {
                JsonTokenType.Number => (ProductFlags)reader.GetInt32(),
                JsonTokenType.String => ParseFlags(reader.GetString()),
                JsonTokenType.StartArray => ReadArray(ref reader),
                _ => throw new JsonException("Неверный формат флагов продукта")
            };
        }

        public override void Write(Utf8JsonWriter writer, ProductFlags value, JsonSerializerOptions options)
        {
            writer.WriteStringValue(value.ToString());
        }

        private static ProductFlags ParseFlags(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return ProductFlags.None;
            }

            if (Enum.TryParse<ProductFlags>(value, true, out var parsed))
            {
                return parsed;
            }

            var result = ProductFlags.None;
            var parts = value.Split(new[] { ',', ';', '|' }, StringSplitOptions.RemoveEmptyEntries);

            foreach (var part in parts)
            {
                if (Enum.TryParse<ProductFlags>(part.Trim(), true, out var flag))
                {
                    result |= flag;
                }
                else
                {
                    throw new JsonException($"Неизвестный флаг продукта: {part.Trim()}");
                }
            }

            return result;
        }

        private static ProductFlags ReadArray(ref Utf8JsonReader reader)
        {
            var result = ProductFlags.None;

            while (reader.Read())
            {
                if (reader.TokenType == JsonTokenType.EndArray)
                {
                    return result;
                }

                if (reader.TokenType != JsonTokenType.String)
                {
                    throw new JsonException("Флаги продукта должны быть строками");
                }

                var flagValue = reader.GetString();
                result |= ParseFlags(flagValue);
            }

            throw new JsonException("Некорректный массив флагов продукта");
        }
    }
}
