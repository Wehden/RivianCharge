import { ChargerStation } from "../types";

export type RootTabParamList = {
  Map: undefined;
  Chargers: undefined;
  Favorites: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  ChargerDetail: { station: ChargerStation };
};
