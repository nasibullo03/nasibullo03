(function (global) {
  "use strict";

  var IDE_TABS = {
    developer: {
      filename: "Developer.cs",
      lang: "csharp",
      code: [
        "public record Developer(",
        '    string Name = "Насибулло Халилов",',
        '    string Role = "Junior C# / .NET",',
        '    string Location = "Худжанд / Бустон",',
        '    string[] Stack = ["C#", ".NET", "OOP", "LINQ", "Git"]',
        ");"
      ].join("\n")
    },
    skills: {
      filename: "Skills.linq",
      lang: "csharp",
      code: [
        'string[] core = ["C#", "OOP", "LINQ", "WPF", "WinForms", "Git"];',
        "",
        "var readyForTeam = core",
        "    .Where(skill => !string.IsNullOrWhiteSpace(skill))",
        "    .OrderBy(skill => skill)",
        "    .ToArray();"
      ].join("\n")
    },
    contacts: {
      filename: "Contacts.json",
      lang: "json",
      code: [
        "{",
        '  "name": "Насибулло Халилов",',
        '  "telegram": "@nasibullo2003",',
        '  "email": "nasibullo.khalilov@bk.ru",',
        '  "github": "https://github.com/nasibullo03",',
        '  "phone": "+992 55 300 31 08",',
        '  "format": "Офис (Худжанд / Бустон)"',
        "}"
      ].join("\n")
    }
  };

  var DOTNET_RUN_LINES = [
    { text: "$ dotnet run --project NK.Portfolio.csproj", tone: "muted" },
    { text: "  Determining projects to restore...", tone: "muted" },
    { text: "  Build succeeded. 0 Warning(s), 0 Error(s).", tone: "success" },
    { text: "Candidate : Насибулло Халилов (Junior C# / .NET)", tone: "accent" },
    { text: "Projects  : Programing-Labs, Matrix, console-text-editor, OOP-C-Sharp", tone: "muted" },
    { text: "Status    : Готов к работе в офисе (Худжанд / Бустон)", tone: "success" }
  ];

  var SKILL_PROJECT_MAP = {
    "using": ["console-text-editor", "programing-labs", "matrix", "oop-c-sharp"],
    "Классы и структуры": ["programing-labs", "matrix", "console-text-editor", "oop-c-sharp"],
    "Наследование": ["matrix", "oop-c-sharp"],
    "virtual / override": ["oop-c-sharp"],
    "Абстрактные классы": ["matrix"],
    "Интерфейсы": ["programing-labs", "console-text-editor"],
    "List<T>": ["programing-labs", "console-text-editor", "oop-c-sharp"],
    "Делегаты": ["matrix"],
    "Лямбда-выражения": ["programing-labs", "console-text-editor"],
    "Windows Forms": ["matrix"],
    "базовый XAML": ["programing-labs"],
    "Алгоритмы": ["programing-labs", "matrix"]
  };

  var PROJECTS = [
    {
      id: "programing-labs",
      title: "Сборник математических и графических задач",
      repoName: "Programing-Labs",
      repoUrl: "https://github.com/nasibullo03/Programing-Labs",
      categories: ["gui"],
      stack: ["C#", "WPF", "XAML", ".NET Framework 4.7.2", "ScottPlot"],
      summary:
        "Десктопное WPF-приложение (Лабы 1–6 КемГУ): численные методы оптимизации, МНК с построением графиков, визуализация 5 сортировок и численное интегрирование.",
      architecture:
        "Навигация между XAML-страницами через словарь MenuItem.MenuItemParametrs, расчётные классы в LabsClases и визуализация графиков через ScottPlot.",
      highlights: [
        "Лаба 1: расчёт плотности детали и телефонный справочник (IPhoneBook, PhoneBook).",
        "Лабы 2–3: поиск минимума функции методами дихотомии и золотого сечения (Ньютона).",
        "Лаба 4: метод наименьших квадратов (линейная и квадратичная аппроксимация) с графиком.",
        "Лаба 5: пошаговая визуализация 5 сортировок (Bubble, Insertion, Shaker, Quick, Bogo).",
        "Лаба 6: вычисление определённого интеграла (прямоугольников, трапеций и Симпсона)."
      ],
      codeTitle: "LabsClases/LeastSquareMethod.cs",
      codeSnippet: [
        "private static void FillValues(List<GraphicPoint> graphicPoints)",
        "{",
        "    Count = graphicPoints.Count;",
        "    X = new double[Count];",
        "    Y = new double[Count];",
        "    int count = 0;",
        "    graphicPoints.ForEach(el =>",
        "    {",
        "        X[count] = el.Xi;",
        "        Y[count] = el.Yi;",
        "        ++count;",
        "    });",
        "}"
      ].join("\n"),
      gifUrl: "https://raw.githubusercontent.com/nasibullo03/Programing-Labs/master/Images/demo.gif",
      gifLabel: "Загрузить GIF-демо WPF-приложения (~9.7 МБ)",
      previewType: "wpf-labs"
    },
    {
      id: "matrix",
      title: "Калькулятор «Квадратная матрица»",
      repoName: "Matrix",
      repoUrl: "https://github.com/nasibullo03/Matrix",
      categories: ["gui", "oop"],
      stack: ["C#", "Windows Forms", ".NET", "SVG.NET", "Перегрузка операторов"],
      summary:
        "Десктопный матричный калькулятор на базе абстрактного класса MatrixsInfo и SquareMatrix с перегрузкой арифметических и сравнительных операторов.",
      architecture:
        "Наследование SquareMatrix : MatrixsInfo, диспетчеризация операций и дочерних форм через Dictionary с делегатами (OperationDelegate / operation) и базовое клонирование через MemberwiseClone.",
      highlights: [
        "Перегрузка операторов +, -, *, /, ==, !=, >, <, >=, <= в SquareMatrix.",
        "Вычисление детерминанта (прямая формула 3×3 и рекурсивное разложение для матриц > 3).",
        "Таблица делегатов Dictionary<Operation, operation> в PerformOperation и обработка невалидных операций через ArgumentException.",
        "Встроенные формы ввода, случайного заполнения и просмотра операций в Windows Forms."
      ],
      codeTitle: "Matrix/MatrixOperation.cs",
      codeSnippet: [
        "public enum Operation",
        "{",
        "    Plus, Minus, Multiply, Divide, Determinant, Minor, Transpose,",
        "    ShowMatrixs, GreateThan, SmallThan, GreatOrEqualThan,",
        "    SmallOrEqualThan, Equal, IsNotEqual",
        "}",
        "",
        "public delegate void operation();",
        "public static Dictionary<Operation, operation> Operations { get; set; }"
      ].join("\n"),
      gifUrl: "https://raw.githubusercontent.com/nasibullo03/Matrix/main/Matrix/Images/MatrixForm.gif",
      gifLabel: "Загрузить GIF-демо MatrixForm (~2.7 МБ)",
      previewType: "matrix-calc"
    },
    {
      id: "console-text-editor",
      title: "Консольный текстовый редактор",
      repoName: "console-text-editor",
      repoUrl: "https://github.com/nasibullo03/console-text-editor",
      categories: ["console", "oop"],
      stack: ["C#", ".NET 5.0", "Memento", "XmlSerializer", "P/Invoke"],
      summary:
        "Консольный текстовый редактор с цветным меню, сохранением снимков состояния через паттерн Memento, XML-сериализацией и управлением окном консоли.",
      architecture:
        "Интерфейс IMemento и снимки UserTextsMemento для стека отката Memory (Stack<IMemento>), потоковая запись using (FileStream) для XmlSerializer и вызовы WinAPI kernel32.dll через DllImport.",
      highlights: [
        "Реализация паттерна Memento (UserTexts, IMemento, UserTextsMemento, Memory со Stack<IMemento>).",
        "Сохранение и загрузка текстов в XML через XmlSerializer с конструкцией using.",
        "Управление режимом QuickEdit и буфером консоли Windows через P/Invoke (GetStdHandle, SetConsoleMode).",
        "Посимвольное редактирование текста в консоли и цветное интерактивное меню."
      ],
      codeTitle: "Console Text Editor/UserTextsMemento.cs",
      codeSnippet: [
        "public UserTextsMemento Save() => new(userTexts);",
        "",
        "public void Restore(IMemento memento)",
        "{",
        "    userTexts = memento.GetTexts();",
        "}",
        "",
        "public class Memory",
        "{",
        "    private Stack<IMemento> history;",
        "    public void Backup() => history.Push(userTexts.Save());",
        "}"
      ].join("\n"),
      gifUrl: null,
      gifLabel: null,
      previewType: "console-editor"
    },
    {
      id: "oop-c-sharp",
      title: "Модель электронных документов на ООП",
      repoName: "OOP-C-Sharp",
      repoUrl: "https://github.com/nasibullo03/OOP-C-Sharp",
      categories: ["console", "oop"],
      stack: ["C#", ".NET 5.0", "ООП", "virtual / override"],
      summary:
        "Объектно-ориентированная иерархия электронных документов с базовым классом Information, перегруженными конструкторами и полиморфным выводом.",
      architecture:
        "Базовый класс Information инкапсулирует общие метаданные (Name, Author, Keywords, Theme, Path), а наследники Word, PDF, Excell, TXT и HTML расширяют их и переопределяют PrintValues().",
      highlights: [
        "Наследование 5 типов документов (Word, PDF, Excell, TXT, HTML) от базового Information.",
        "Перегрузка конструкторов с делегированием в базовый класс через : base(...).",
        "Полиморфное переопределение virtual / override для цветного вывода свойств в консоль.",
        "Работа со списком List<PDF> и перебор коллекций в точке входа Program.Main."
      ],
      codeTitle: "Information.cs & PDF.cs",
      codeSnippet: [
        "class Information",
        "{",
        "    public string Name { get; set; }",
        "    public string Author { get; set; }",
        "    public string[] Keywords { get; set; }",
        "    protected virtual void Print(string param, string value) { ... }",
        "    public virtual void PrintValues() { ... }",
        "}",
        "",
        "class PDF : Information",
        "{",
        "    public override void PrintValues() { base.PrintValues(); ... }",
        "}"
      ].join("\n"),
      gifUrl: null,
      gifLabel: null,
      previewType: "oop-docs"
    }
  ];

  global.NKPortfolioData = {
    IDE_TABS: IDE_TABS,
    DOTNET_RUN_LINES: DOTNET_RUN_LINES,
    SKILL_PROJECT_MAP: SKILL_PROJECT_MAP,
    PROJECTS: PROJECTS
  };
})(window);
