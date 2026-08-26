import { Text as DefaultText, View as DefaultView } from 'react-native';
import Colors from '../constants/Colors';

export function Text(props: any) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  return <DefaultText style={[{ color: Colors.light.text }, style]} {...otherProps} />;
}

export function View(props: any) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  return <DefaultView style={[{ backgroundColor: Colors.light.background }, style]} {...otherProps} />;
}
