import type { Ask } from "./checklist";

export const message = (asks: Ask[]) => "A few questions before we start. Pick an option or answer in your own words.\n\n" +
  asks.map((a, n) => `${n + 1}. ${a.q}` + (a.options.length ? "\n" + a.options.map((o, i) => `   ${String.fromCharCode(97 + i)}) ${o}`).join("\n") : "")).join("\n\n");

// The user runs this once at script.google.com. No sign-in or API is needed inside BriefReady.
export const formScript = (asks: Ask[]) => `function createClientForm() {
  var asks = ${JSON.stringify(asks, null, 2)};
  var form = FormApp.create("Website project questions");
  form.setDescription("Choose what fits or write your own answer. Skip anything you are unsure about.");
  asks.forEach(function (a) {
    if (!a.options.length) { form.addParagraphTextItem().setTitle(a.q); return; }
    var item = a.multi ? form.addCheckboxItem() : form.addMultipleChoiceItem();
    item.setTitle(a.q).setChoiceValues(a.options).showOtherOption(true);
  });
  form.addParagraphTextItem().setTitle("Anything else we should know?");
  var sheet = SpreadsheetApp.create("Website project answers");
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());
  if (form.supportsAdvancedResponderPermissions()) form.setPublished(true);
  Logger.log("Send this to your client: " + form.getPublishedUrl());
  Logger.log("Answers are stored here: " + sheet.getUrl());
}
`;
