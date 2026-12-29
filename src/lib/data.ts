const formato = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export const dataCurta = (data: string) => formato.format(new Date(data));
