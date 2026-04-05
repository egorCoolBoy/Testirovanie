using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Testing.Migrations
{
    /// <inheritdoc />
    public partial class @new : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PhotoId",
                table: "Dishes");

            migrationBuilder.AddColumn<List<string>>(
                name: "Photos",
                table: "Dishes",
                type: "text[]",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Photos",
                table: "Dishes");

            migrationBuilder.AddColumn<int>(
                name: "PhotoId",
                table: "Dishes",
                type: "integer",
                nullable: true);
        }
    }
}
