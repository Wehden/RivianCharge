import { ChargerStation } from "../types";

export type RootTabParamList = {
  Map: undefined;
  Trip: undefined;
  Chargers: undefined;
  Favorites: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  ChargerDetail: { station: ChargerStation };
};
